import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  List,
  SlidersHorizontal,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DayPopover } from './components/DayPopover';
import { MonthlyCalendarView } from './components/MonthlyCalendarView';
import { MyCoursesSidebar } from './components/MyCoursesSidebar';
import { OverlapBanner } from './components/OverlapBanner';
import { PeriodControlsSidebar } from './components/PeriodControlsSidebar';
import { PerpetualListView } from './components/PerpetualListView';
import { SyncModal, type SyncStatus } from './components/SyncModal';
import { TopBar } from './components/TopBar';
import {
  COURSE_PALETTES,
  DEFAULT_SELECTED_COURSE_IDS,
  SCHEDULES,
  getScheduleKey,
  type EvaluationMode,
  type ExamPeriod,
  type PartialNumber,
  type ScheduleKey,
  type Semester,
} from './data/calendarioPerpetuo';
import {
  SyncConflictError,
  createSyncSession,
  fetchSyncSnapshot,
  formatSyncCode,
  getSyncApiBaseUrl,
  isValidSyncCode,
  mergeSyncState,
  normalizeSyncCode,
  pushSyncSnapshot,
  sanitizeSyncPayload,
  type SyncSnapshot,
  type SyncStatePayload,
} from './utils/syncClient';
import {
  applyCourseOverridesToItems,
  computeMergedCalendars,
  computeScheduleDates,
  downloadIcsFile,
  findMergedOverlaps,
  findSelectedOverlaps,
  formatCompactDateEs,
  generateIcsContent,
  generateMergedIcsContent,
  getCourseOverrideKey,
  getSelectionGroupKey,
  getUruguayHolidaysForYears,
  parseIsoDate,
  type CourseDetailsOverride,
  type CustomEvaluation,
  type SelectionGroupKey,
  type SyncedCalendarItem,
} from './utils/uruguayCalendar';

const STORAGE_KEY = 'calendario-fing-v1';
const THEME_STORAGE_KEY = 'rindo-theme';
const SYNC_STORAGE_KEY = 'rindo-sync-v1';
const AUTO_PUSH_DEBOUNCE_MS = 4000;
const AUTO_PULL_COOLDOWN_MS = 30_000;

interface PersistedSyncMeta {
  code: string;
  updatedAt: number;
}

function loadSyncMeta(): PersistedSyncMeta | null {
  try {
    const raw = window.localStorage.getItem(SYNC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { code?: unknown; updatedAt?: unknown };
    if (typeof parsed.code === 'string' && isValidSyncCode(parsed.code)) {
      return {
        code: normalizeSyncCode(parsed.code),
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function saveSyncMeta(meta: PersistedSyncMeta | null): void {
  try {
    if (!meta) {
      window.localStorage.removeItem(SYNC_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(meta));
    }
  } catch {
    // Ignore storage write errors
  }
}

type ThemePreference = 'system' | 'light' | 'dark';

function loadThemePreference(): ThemePreference {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'system';
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

const SELECTION_GROUP_KEYS: SelectionGroupKey[] = [
  'parciales-s1',
  'parciales-s2',
  'examenes-febrero',
  'examenes-julio',
  'examenes-diciembre',
];

function createDefaultSelectedByGroup(): Record<SelectionGroupKey, string[]> {
  return {
    'parciales-s1': [...DEFAULT_SELECTED_COURSE_IDS],
    'parciales-s2': [],
    'examenes-febrero': [],
    'examenes-julio': [],
    'examenes-diciembre': [],
  };
}

function isPlausibleStartDate(iso: string): boolean {
  const parsed = parseIsoDate(iso);
  return Boolean(parsed && parsed.getFullYear() >= 2000 && parsed.getFullYear() <= 2100);
}

interface PersistedState {
  mode: EvaluationMode;
  semester: Semester;
  partial: PartialNumber;
  examPeriod: ExamPeriod;
  selectedByGroup: Record<SelectionGroupKey, string[]>;
  startDateBySchedule: Partial<Record<ScheduleKey, string>>;
  customEvaluations: CustomEvaluation[];
  courseOverrides: Record<string, CourseDetailsOverride>;
}

interface LegacyPersistedState extends Partial<PersistedState> {
  selectedCourseIds?: unknown;
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LegacyPersistedState;
      const defaults = createDefaultSelectedByGroup();

      if (parsed.selectedByGroup && typeof parsed.selectedByGroup === 'object') {
        for (const groupKey of SELECTION_GROUP_KEYS) {
          const rawList = parsed.selectedByGroup[groupKey];
          if (Array.isArray(rawList)) {
            defaults[groupKey] = rawList.filter((id): id is string => typeof id === 'string');
          }
        }
      } else if (Array.isArray(parsed.selectedCourseIds)) {
        // Migrate legacy flat selection into 1er Semestre; keep other periods independent
        defaults['parciales-s1'] = parsed.selectedCourseIds.filter(
          (id): id is string => typeof id === 'string'
        );
      }

      const sanitized = sanitizeSyncPayload({
        ...parsed,
        selectedByGroup: defaults,
      });
      if (sanitized) {
        return sanitized;
      }
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }

  return {
    mode: 'parciales',
    semester: 1,
    partial: 1,
    examPeriod: 'febrero',
    selectedByGroup: createDefaultSelectedByGroup(),
    startDateBySchedule: {},
    customEvaluations: [],
    courseOverrides: {},
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [themePreference, setThemePreference] = useState<ThemePreference>(() =>
    loadThemePreference()
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    getSystemPrefersDark()
  );

  const isDark =
    themePreference === 'dark' || (themePreference === 'system' && systemPrefersDark);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const handleChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const handleToggleTheme = useCallback(() => {
    const next: ThemePreference = isDark ? 'light' : 'dark';
    setThemePreference(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const [mode, setMode] = useState<EvaluationMode>(initial.mode);
  const [semester, setSemester] = useState<Semester>(initial.semester);
  const [partial, setPartial] = useState<PartialNumber>(initial.partial);
  const [examPeriod, setExamPeriod] = useState<ExamPeriod>(initial.examPeriod);
  const [selectedByGroup, setSelectedByGroup] = useState<Record<SelectionGroupKey, string[]>>(
    initial.selectedByGroup
  );
  const [startDateBySchedule, setStartDateBySchedule] = useState<
    Partial<Record<ScheduleKey, string>>
  >(initial.startDateBySchedule);
  const [customEvaluations, setCustomEvaluations] = useState<CustomEvaluation[]>(
    initial.customEvaluations
  );
  const [courseOverrides, setCourseOverrides] = useState<
    Record<string, CourseDetailsOverride>
  >(initial.courseOverrides);

  const scheduleKey = getScheduleKey(mode, semester, partial, examPeriod);
  const activeGroupKey = getSelectionGroupKey(scheduleKey);
  const currentSchedule = SCHEDULES[scheduleKey];
  const currentStartDate = startDateBySchedule[scheduleKey] ?? '';

  const selectedSetsByGroup = useMemo<Record<SelectionGroupKey, Set<string>>>(
    () => ({
      'parciales-s1': new Set(selectedByGroup['parciales-s1']),
      'parciales-s2': new Set(selectedByGroup['parciales-s2']),
      'examenes-febrero': new Set(selectedByGroup['examenes-febrero']),
      'examenes-julio': new Set(selectedByGroup['examenes-julio']),
      'examenes-diciembre': new Set(selectedByGroup['examenes-diciembre']),
    }),
    [selectedByGroup]
  );

  const activeSelectedCourseIds = selectedSetsByGroup[activeGroupKey];

  const isItemSelected = useCallback(
    (item: SyncedCalendarItem) => {
      if (item.isCustom || item.scheduleKey === 'custom') return true;
      return selectedSetsByGroup[getSelectionGroupKey(item.scheduleKey)].has(item.id);
    },
    [selectedSetsByGroup]
  );

  const [viewPreference, setViewPreference] = useState<'calendario' | 'perpetuo'>(() =>
    currentStartDate ? 'calendario' : 'perpetuo'
  );
  const [onlyMine, setOnlyMine] = useState(false);

  const [calendarMonthState, setCalendarMonthState] = useState<{
    year: number;
    monthIndex: number;
  }>(() => {
    if (currentStartDate) {
      const initialComputed = computeScheduleDates(currentSchedule.items, currentStartDate);
      const parsed = parseIsoDate(initialComputed.firstExamIso ?? currentStartDate);
      if (parsed) {
        return { year: parsed.getFullYear(), monthIndex: parsed.getMonth() };
      }
    }
    if (initial.customEvaluations.length > 0) {
      const earliest = [...initial.customEvaluations].sort((a, b) =>
        a.isoDate.localeCompare(b.isoDate)
      )[0];
      const parsed = parseIsoDate(earliest.isoDate);
      if (parsed) {
        return { year: parsed.getFullYear(), monthIndex: parsed.getMonth() };
      }
    }
    const now = new Date();
    return { year: now.getFullYear(), monthIndex: now.getMonth() };
  });

  const [popoverState, setPopoverState] = useState<{
    isoDate: string;
    anchorRect: DOMRect;
  } | null>(null);
  const [highlightedDate, setHighlightedDate] = useState<string | null>(null);
  const [pendingJumpIso, setPendingJumpIso] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);

  // Cloud continuous sync state (Cloudflare Worker + KV)
  const isSyncConfigured = useMemo(() => Boolean(getSyncApiBaseUrl()), []);
  const initialSyncMeta = useMemo(() => loadSyncMeta(), []);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncCode, setSyncCode] = useState<string | null>(initialSyncMeta?.code ?? null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(
    initialSyncMeta?.updatedAt || null
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    initialSyncMeta?.code ? 'synced' : 'idle'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const lastSyncedAtRef = useRef<number>(initialSyncMeta?.updatedAt ?? 0);
  const lastSyncedJsonRef = useRef<string>('');
  const skipNextPushRef = useRef<boolean>(false);
  const initialPullDoneRef = useRef<boolean>(!initialSyncMeta?.code);
  const lastPullAtRef = useRef<number>(0);
  const hasPendingPushRef = useRef<boolean>(false);
  const pendingPushTimerRef = useRef<number | null>(null);

  const currentSyncPayload = useMemo<SyncStatePayload>(
    () => ({
      mode,
      semester,
      partial,
      examPeriod,
      selectedByGroup,
      startDateBySchedule,
      customEvaluations,
      courseOverrides,
    }),
    [
      mode,
      semester,
      partial,
      examPeriod,
      selectedByGroup,
      startDateBySchedule,
      customEvaluations,
      courseOverrides,
    ]
  );

  const currentPayloadRef = useRef<SyncStatePayload>(currentSyncPayload);
  currentPayloadRef.current = currentSyncPayload;

  const applySyncedPayload = useCallback(
    (payload: SyncStatePayload, updatedAt: number, suppressPush: boolean) => {
      if (suppressPush) {
        skipNextPushRef.current = true;
        lastSyncedJsonRef.current = JSON.stringify(payload);
      }
      setMode(payload.mode);
      setSemester(payload.semester);
      setPartial(payload.partial);
      setExamPeriod(payload.examPeriod);
      setSelectedByGroup(payload.selectedByGroup);
      setStartDateBySchedule(payload.startDateBySchedule);
      setCustomEvaluations(payload.customEvaluations);
      setCourseOverrides(payload.courseOverrides);
      lastSyncedAtRef.current = updatedAt;
      setLastSyncedAt(updatedAt);
    },
    []
  );

  // Persist user preferences locally
  useEffect(() => {
    try {
      const payload: PersistedState = {
        mode,
        semester,
        partial,
        examPeriod,
        selectedByGroup,
        startDateBySchedule,
        customEvaluations,
        courseOverrides,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    mode,
    semester,
    partial,
    examPeriod,
    selectedByGroup,
    startDateBySchedule,
    customEvaluations,
    courseOverrides,
  ]);

  const validStartDate = isPlausibleStartDate(currentStartDate) ? currentStartDate : null;

  const currentItemsWithOverrides = useMemo(
    () => applyCourseOverridesToItems(currentSchedule.items, scheduleKey, courseOverrides),
    [currentSchedule.items, scheduleKey, courseOverrides]
  );

  // Compute real dates from perpetual schedule (always skipping Sundays & Uruguay holidays)
  const computed = useMemo(
    () => computeScheduleDates(currentItemsWithOverrides, validStartDate),
    [currentItemsWithOverrides, validStartDate]
  );

  // Merge all periods that have a start date loaded + custom evaluations onto the monthly calendar
  const mergedCalendar = useMemo(
    () =>
      computeMergedCalendars(
        SCHEDULES,
        startDateBySchedule,
        scheduleKey,
        customEvaluations,
        courseOverrides
      ),
    [startDateBySchedule, scheduleKey, customEvaluations, courseOverrides]
  );
  const isMultiPeriod = mergedCalendar.activePeriods.length > 1;

  // Dynamic holidays map for the currently displayed calendar year (for DayPopover accuracy)
  const viewedYearHolidaysMap = useMemo(
    () =>
      getUruguayHolidaysForYears([
        calendarMonthState.year - 1,
        calendarMonthState.year,
        calendarMonthState.year + 1,
      ]),
    [calendarMonthState.year]
  );

  // Detect overlaps among selected courses (for current period & across synced periods + custom)
  const sidebarConflicts = useMemo(
    () => findSelectedOverlaps(computed.days, activeSelectedCourseIds),
    [computed.days, activeSelectedCourseIds]
  );

  const mergedConflicts = useMemo(
    () => findMergedOverlaps(mergedCalendar.dateToItems, isItemSelected),
    [mergedCalendar.dateToItems, isItemSelected]
  );

  const hasStartDate = Boolean(validStartDate && computed.firstExamIso);
  const effectiveView: 'calendario' | 'perpetuo' = hasStartDate
    ? viewPreference
    : 'perpetuo';

  const activeConflicts =
    effectiveView === 'calendario' && (isMultiPeriod || customEvaluations.length > 0)
      ? mergedConflicts
      : sidebarConflicts;

  // Keep calendar month aligned whenever switching scheduleKey with a saved date
  useEffect(() => {
    setPopoverState(null);
    setHighlightedDate(null);
    setPendingJumpIso(null);
    if (currentStartDate) {
      const targetIso = computed.firstExamIso ?? currentStartDate;
      const d = parseIsoDate(targetIso);
      if (d) {
        setCalendarMonthState({ year: d.getFullYear(), monthIndex: d.getMonth() });
      }
      setViewPreference('calendario');
    } else {
      setViewPreference('perpetuo');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleKey]);

  // Clear highlight ring shortly after jumping to an overlapping day
  useEffect(() => {
    if (!highlightedDate) return;
    const timer = window.setTimeout(() => setHighlightedDate(null), 2400);
    return () => window.clearTimeout(timer);
  }, [highlightedDate]);

  // After switching view/month via OverlapBanner "Ir al día", scroll to the target cell and open its popover
  useEffect(() => {
    if (!pendingJumpIso || effectiveView !== 'calendario') return;
    const targetDate = parseIsoDate(pendingJumpIso);
    if (
      !targetDate ||
      targetDate.getFullYear() !== calendarMonthState.year ||
      targetDate.getMonth() !== calendarMonthState.monthIndex
    ) {
      return;
    }

    const isoToOpen = pendingJumpIso;
    let cancelled = false;
    let rafId = 0;
    let openTimerId = 0;

    // Wait briefly so AnimatePresence / calendar DOM settles before measuring
    const locateTimerId = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(() => {
        if (cancelled) return;
        const cellButton = document.querySelector<HTMLButtonElement>(
          `button[data-iso="${isoToOpen}"]`
        );
        if (!cellButton) {
          setPendingJumpIso(null);
          return;
        }

        cellButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
        openTimerId = window.setTimeout(() => {
          if (cancelled) return;
          const freshRect = cellButton.getBoundingClientRect();
          setPopoverState({ isoDate: isoToOpen, anchorRect: freshRect });
          setPendingJumpIso(null);
        }, 260);
      });
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(locateTimerId);
      window.clearTimeout(openTimerId);
      window.cancelAnimationFrame(rafId);
    };
  }, [pendingJumpIso, effectiveView, calendarMonthState.year, calendarMonthState.monthIndex]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const pushPayloadToCloud = useCallback(
    async (
      code: string,
      payload: SyncStatePayload,
      options?: { keepalive?: boolean; retryOnConflict?: boolean }
    ) => {
      const serialized = JSON.stringify(payload);
      try {
        const result = await pushSyncSnapshot(code, payload, {
          baseUpdatedAt: lastSyncedAtRef.current || undefined,
          keepalive: options?.keepalive,
        });
        lastSyncedJsonRef.current = serialized;
        lastSyncedAtRef.current = result.updatedAt;
        hasPendingPushRef.current = false;
        setLastSyncedAt(result.updatedAt);
        saveSyncMeta({ code: result.code, updatedAt: result.updatedAt });
        setSyncStatus('synced');
        setSyncError(null);
      } catch (err) {
        if (err instanceof SyncConflictError) {
          const merged = mergeSyncState(currentPayloadRef.current, err.remote.payload);
          applySyncedPayload(merged, err.remote.updatedAt, true);
          saveSyncMeta({ code: err.remote.code, updatedAt: err.remote.updatedAt });
          if (options?.retryOnConflict !== false) {
            try {
              const retried = await pushSyncSnapshot(code, merged, {
                baseUpdatedAt: err.remote.updatedAt,
                keepalive: options?.keepalive,
              });
              lastSyncedJsonRef.current = JSON.stringify(merged);
              lastSyncedAtRef.current = retried.updatedAt;
              hasPendingPushRef.current = false;
              setLastSyncedAt(retried.updatedAt);
              saveSyncMeta({ code: retried.code, updatedAt: retried.updatedAt });
              setSyncStatus('synced');
              setSyncError(null);
              return;
            } catch (retryErr) {
              setSyncStatus('error');
              setSyncError(
                retryErr instanceof Error
                  ? retryErr.message
                  : 'No se pudieron guardar los cambios combinados'
              );
              return;
            }
          }
          hasPendingPushRef.current = false;
          setSyncStatus('synced');
          setSyncError(null);
          return;
        }
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'No se pudieron guardar los cambios');
      }
    },
    [applySyncedPayload]
  );

  const pullFromCloud = useCallback(
    async (code: string, notifyIfUpdated: boolean, force = false) => {
      if (!isSyncConfigured) return;
      const now = Date.now();
      if (!force && now - lastPullAtRef.current < AUTO_PULL_COOLDOWN_MS) {
        return;
      }
      lastPullAtRef.current = now;
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const snapshot = await fetchSyncSnapshot(code);
        if (snapshot.updatedAt > lastSyncedAtRef.current) {
          applySyncedPayload(snapshot.payload, snapshot.updatedAt, true);
          saveSyncMeta({ code: snapshot.code, updatedAt: snapshot.updatedAt });
          hasPendingPushRef.current = false;
          if (notifyIfUpdated) {
            showToast('Calendario actualizado desde la nube');
          }
        } else {
          skipNextPushRef.current = false;
          lastSyncedJsonRef.current = JSON.stringify(currentPayloadRef.current);
          if (notifyIfUpdated) {
            showToast('Tu calendario ya está al día');
          }
        }
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Error de sincronización');
      } finally {
        initialPullDoneRef.current = true;
      }
    },
    [isSyncConfigured, applySyncedPayload, showToast]
  );

  // Pull latest remote snapshot on load, respect cooldown on visibility restore,
  // and flush pending edits when leaving the page
  useEffect(() => {
    if (!syncCode || !isSyncConfigured) return;
    if (!initialPullDoneRef.current) {
      void pullFromCloud(syncCode, false, true);
    }

    const flushPendingPush = () => {
      if (!hasPendingPushRef.current || !initialPullDoneRef.current) return;
      if (pendingPushTimerRef.current !== null) {
        window.clearTimeout(pendingPushTimerRef.current);
        pendingPushTimerRef.current = null;
      }
      void pushPayloadToCloud(syncCode, currentPayloadRef.current, {
        keepalive: true,
        retryOnConflict: false,
      });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void pullFromCloud(syncCode, false, false);
      } else if (document.visibilityState === 'hidden') {
        flushPendingPush();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', flushPendingPush);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', flushPendingPush);
    };
  }, [syncCode, isSyncConfigured, pullFromCloud, pushPayloadToCloud]);

  // Synchronize multiple tabs in the same browser via localStorage events without hitting Cloudflare KV
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = sanitizeSyncPayload(JSON.parse(e.newValue));
          if (parsed) {
            applySyncedPayload(parsed, lastSyncedAtRef.current, true);
          }
        } catch {
          // Ignore malformed storage events
        }
      } else if (e.key === SYNC_STORAGE_KEY) {
        if (!e.newValue) {
          setSyncCode(null);
          setLastSyncedAt(null);
          setSyncStatus('idle');
          setSyncError(null);
          lastSyncedAtRef.current = 0;
          lastSyncedJsonRef.current = '';
          hasPendingPushRef.current = false;
          initialPullDoneRef.current = true;
          return;
        }
        try {
          const parsed = JSON.parse(e.newValue) as { code?: unknown; updatedAt?: unknown };
          if (typeof parsed.code === 'string' && isValidSyncCode(parsed.code)) {
            const code = normalizeSyncCode(parsed.code);
            const updatedAt = typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0;
            lastSyncedAtRef.current = updatedAt;
            initialPullDoneRef.current = true;
            setSyncCode(code);
            setLastSyncedAt(updatedAt || null);
            setSyncStatus('synced');
          }
        } catch {
          // Ignore malformed sync meta events
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [applySyncedPayload]);

  // Debounced auto-push whenever local state changes while linked
  useEffect(() => {
    if (!syncCode || !isSyncConfigured || !initialPullDoneRef.current) return;
    const serialized = JSON.stringify(currentSyncPayload);
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      lastSyncedJsonRef.current = serialized;
      hasPendingPushRef.current = false;
      return;
    }
    if (serialized === lastSyncedJsonRef.current) {
      hasPendingPushRef.current = false;
      return;
    }

    hasPendingPushRef.current = true;
    setSyncStatus('syncing');
    const timerId = window.setTimeout(() => {
      pendingPushTimerRef.current = null;
      void pushPayloadToCloud(syncCode, currentSyncPayload);
    }, AUTO_PUSH_DEBOUNCE_MS);
    pendingPushTimerRef.current = timerId;

    return () => {
      window.clearTimeout(timerId);
      if (pendingPushTimerRef.current === timerId) {
        pendingPushTimerRef.current = null;
      }
    };
  }, [syncCode, isSyncConfigured, currentSyncPayload, pushPayloadToCloud]);

  const handleCreateSyncCode = useCallback(
    async (turnstileToken?: string) => {
      const result = await createSyncSession(currentPayloadRef.current, { turnstileToken });
      const serialized = JSON.stringify(currentPayloadRef.current);
      skipNextPushRef.current = true;
      initialPullDoneRef.current = true;
      hasPendingPushRef.current = false;
      lastPullAtRef.current = Date.now();
      lastSyncedJsonRef.current = serialized;
      lastSyncedAtRef.current = result.updatedAt;
      setSyncCode(result.code);
      setLastSyncedAt(result.updatedAt);
      setSyncStatus('synced');
      setSyncError(null);
      saveSyncMeta({ code: result.code, updatedAt: result.updatedAt });
      showToast(`Código ${formatSyncCode(result.code)} creado y vinculado`);
    },
    [showToast]
  );

  const handleLinkSnapshot = useCallback(
    async (snapshot: SyncSnapshot, strategy: 'replace' | 'merge') => {
      initialPullDoneRef.current = true;
      hasPendingPushRef.current = false;
      lastPullAtRef.current = Date.now();

      if (strategy === 'replace') {
        applySyncedPayload(snapshot.payload, snapshot.updatedAt, true);
        setSyncCode(snapshot.code);
        setSyncStatus('synced');
        setSyncError(null);
        saveSyncMeta({ code: snapshot.code, updatedAt: snapshot.updatedAt });
        showToast(`Vinculado con el código ${formatSyncCode(snapshot.code)}`);
        return;
      }

      const merged = mergeSyncState(currentPayloadRef.current, snapshot.payload);
      const pushed = await pushSyncSnapshot(snapshot.code, merged, {
        baseUpdatedAt: snapshot.updatedAt,
      });
      applySyncedPayload(merged, pushed.updatedAt, true);
      setSyncCode(snapshot.code);
      setSyncStatus('synced');
      setSyncError(null);
      saveSyncMeta({ code: snapshot.code, updatedAt: pushed.updatedAt });
      showToast(`Datos combinados y vinculados (${formatSyncCode(snapshot.code)})`);
    },
    [applySyncedPayload, showToast]
  );

  const handleSyncNow = useCallback(async () => {
    if (!syncCode) return;
    await pullFromCloud(syncCode, true, true);
  }, [syncCode, pullFromCloud]);

  const handleUnlinkSync = useCallback(() => {
    if (pendingPushTimerRef.current !== null) {
      window.clearTimeout(pendingPushTimerRef.current);
      pendingPushTimerRef.current = null;
    }
    setSyncCode(null);
    setLastSyncedAt(null);
    setSyncStatus('idle');
    setSyncError(null);
    lastSyncedAtRef.current = 0;
    lastSyncedJsonRef.current = '';
    hasPendingPushRef.current = false;
    initialPullDoneRef.current = true;
    saveSyncMeta(null);
    showToast('Dispositivo desvinculado');
  }, [showToast]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleClosePopover = useCallback(() => {
    setPopoverState(null);
  }, []);

  const handleStartDateChange = (nextIso: string) => {
    setPopoverState(null);
    setHighlightedDate(null);
    setPendingJumpIso(null);
    setStartDateBySchedule((prev) => ({
      ...prev,
      [scheduleKey]: nextIso,
    }));

    if (nextIso && isPlausibleStartDate(nextIso)) {
      const nextComputed = computeScheduleDates(currentSchedule.items, nextIso);
      const targetIso = nextComputed.firstExamIso ?? nextIso;
      const parsed = parseIsoDate(targetIso);
      if (parsed) {
        setCalendarMonthState({
          year: parsed.getFullYear(),
          monthIndex: parsed.getMonth(),
        });
        setViewPreference('calendario');
      }
    } else {
      setViewPreference('perpetuo');
    }
  };

  const handleToggleCourse = (courseId: string, targetScheduleKey: ScheduleKey = scheduleKey) => {
    const groupKey = getSelectionGroupKey(targetScheduleKey);
    setSelectedByGroup((prev) => {
      const currentList = prev[groupKey];
      const nextList = currentList.includes(courseId)
        ? currentList.filter((id) => id !== courseId)
        : [...currentList, courseId];
      return {
        ...prev,
        [groupKey]: nextList,
      };
    });
  };

  const handleAddCustomEvaluation = (data: {
    name: string;
    evaluationType: string;
    isoDate: string;
    startTime?: string;
    durationMinutes?: number;
    room?: string;
  }) => {
    if (!isPlausibleStartDate(data.isoDate)) return;
    const nextColorIndex =
      customEvaluations.length > 0
        ? (customEvaluations[customEvaluations.length - 1].colorIndex + 1) %
          COURSE_PALETTES.length
        : 2; // lavender start so it stands out nicely
    const cleanName = data.name.trim().slice(0, 120);
    const cleanType = data.evaluationType.trim().slice(0, 60);
    const cleanRoom = data.room?.trim().slice(0, 120) || undefined;
    if (!cleanName || !cleanType) return;

    const newEval: CustomEvaluation = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      evaluationType: cleanType,
      isoDate: data.isoDate,
      colorIndex: nextColorIndex,
      startTime: data.startTime,
      durationMinutes: data.durationMinutes,
      room: cleanRoom,
    };
    setCustomEvaluations((prev) => [...prev, newEval]);

    const parsed = parseIsoDate(data.isoDate);
    if (parsed && hasStartDate) {
      setCalendarMonthState({ year: parsed.getFullYear(), monthIndex: parsed.getMonth() });
      setViewPreference('calendario');
      setHighlightedDate(data.isoDate);
    }
    showToast(`Se sumó "${cleanName}" (${cleanType}) al calendario`);
  };

  const handleUpdateCustomEvaluation = (
    id: string,
    updates: {
      name: string;
      evaluationType: string;
      isoDate: string;
      startTime?: string;
      durationMinutes?: number;
      room?: string;
    }
  ) => {
    if (!isPlausibleStartDate(updates.isoDate)) return;
    const cleanName = updates.name.trim().slice(0, 120);
    const cleanType = updates.evaluationType.trim().slice(0, 60);
    const cleanRoom = updates.room?.trim().slice(0, 120) || undefined;
    if (!cleanName || !cleanType) return;

    const previous = customEvaluations.find((ev) => ev.id === id);
    setCustomEvaluations((prev) =>
      prev.map((ev) =>
        ev.id === id
          ? {
              ...ev,
              name: cleanName,
              evaluationType: cleanType,
              isoDate: updates.isoDate,
              startTime: updates.startTime,
              durationMinutes: updates.durationMinutes,
              endTime: undefined,
              room: cleanRoom,
            }
          : ev
      )
    );

    // If the date changed, jump to the new date on the calendar
    if (previous && previous.isoDate !== updates.isoDate) {
      const parsed = parseIsoDate(updates.isoDate);
      if (parsed) {
        setPopoverState(null);
        setCalendarMonthState({ year: parsed.getFullYear(), monthIndex: parsed.getMonth() });
        setHighlightedDate(updates.isoDate);
      }
    }
    showToast(`Se actualizó "${cleanName}"`);
  };

  const handleUpdateCourseDetails = (
    targetScheduleKey: ScheduleKey,
    courseId: string,
    details: CourseDetailsOverride
  ) => {
    const key = getCourseOverrideKey(targetScheduleKey, courseId);
    const cleanRoom = details.room?.trim().slice(0, 120) || undefined;
    const hasValues = Boolean(details.startTime || details.durationMinutes || cleanRoom);
    setCourseOverrides((prev) => {
      if (!hasValues) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return {
        ...prev,
        [key]: {
          startTime: details.startTime,
          durationMinutes: details.durationMinutes,
          room: cleanRoom,
        },
      };
    });
    showToast(hasValues ? 'Datos de la evaluación actualizados' : 'Datos de la evaluación limpiados');
  };

  const handleRemoveCustomEvaluation = (id: string) => {
    setCustomEvaluations((prev) => prev.filter((ev) => ev.id !== id));
  };

  const handleClearSelected = () => {
    setSelectedByGroup((prev) => ({
      ...prev,
      [activeGroupKey]: [],
    }));
    if (onlyMine && customEvaluations.length === 0) setOnlyMine(false);
  };

  const handlePrevMonth = () => {
    setPopoverState(null);
    setCalendarMonthState((prev) => {
      if (prev.monthIndex === 0) return { year: prev.year - 1, monthIndex: 11 };
      return { year: prev.year, monthIndex: prev.monthIndex - 1 };
    });
  };

  const handleNextMonth = () => {
    setPopoverState(null);
    setCalendarMonthState((prev) => {
      if (prev.monthIndex === 11) return { year: prev.year + 1, monthIndex: 0 };
      return { year: prev.year, monthIndex: prev.monthIndex + 1 };
    });
  };

  const handleJumpToStartMonth = () => {
    setPopoverState(null);
    const targetIso =
      computed.firstExamIso ??
      currentStartDate ??
      (customEvaluations.length > 0
        ? [...customEvaluations].sort((a, b) => a.isoDate.localeCompare(b.isoDate))[0].isoDate
        : '');
    const d = parseIsoDate(targetIso);
    if (d) {
      setCalendarMonthState({ year: d.getFullYear(), monthIndex: d.getMonth() });
    }
  };

  const handleJumpToDate = (isoDate: string) => {
    if (!hasStartDate) return;
    const d = parseIsoDate(isoDate);
    if (!d) return;
    setRightDrawerOpen(false);
    setLeftDrawerOpen(false);
    setPopoverState(null);
    setCalendarMonthState({ year: d.getFullYear(), monthIndex: d.getMonth() });
    setViewPreference('calendario');
    setHighlightedDate(isoDate);
    setPendingJumpIso(isoDate);
  };

  // Lock body scroll and handle Escape / desktop resize while a mobile drawer is open
  useEffect(() => {
    if (!leftDrawerOpen && !rightDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLeftDrawerOpen(false);
        setRightDrawerOpen(false);
      }
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setLeftDrawerOpen(false);
        setRightDrawerOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [leftDrawerOpen, rightDrawerOpen]);

  const mobilePeriodShortLabel =
    mode === 'parciales'
      ? `${semester === 1 ? '1er' : '2do'} Sem · ${partial === 1 ? '1er' : '2do'} Parcial`
      : `Exámenes · ${
          examPeriod === 'febrero'
            ? 'Febrero'
            : examPeriod === 'julio'
              ? 'Julio'
              : 'Diciembre'
        }`;

  const openPeriodDrawerAndFocusDate = useCallback(() => {
    setLeftDrawerOpen(true);
    window.setTimeout(() => {
      document.getElementById('drawer-start-date-input')?.focus();
    }, 180);
  }, []);

  const handleExportIcs = () => {
    if (!hasStartDate && customEvaluations.length === 0) return;
    if (isMultiPeriod || customEvaluations.length > 0) {
      const content = generateMergedIcsContent(
        isMultiPeriod ? 'Rindo - Calendario sincronizado' : `Rindo - ${currentSchedule.title}`,
        mergedCalendar.dateToItems,
        isItemSelected
      );
      downloadIcsFile(
        isMultiPeriod
          ? 'rindo-calendario-sincronizado.ics'
          : `rindo-${scheduleKey.replace(/[^a-z0-9-]/gi, '-')}.ics`,
        content
      );
      showToast('Calendario exportado en formato .ics');
      return;
    }

    const content = generateIcsContent(
      currentSchedule.title,
      computed.days,
      activeSelectedCourseIds
    );
    const safeSlug = scheduleKey.replace(/[^a-z0-9-]/gi, '-');
    downloadIcsFile(`rindo-${safeSlug}.ics`, content);
    showToast('Calendario exportado en formato .ics');
  };

  const popoverItems = popoverState
    ? mergedCalendar.dateToItems.get(popoverState.isoDate) ?? []
    : [];
  const popoverDayBadges = popoverState
    ? mergedCalendar.dateToDayBadges.get(popoverState.isoDate) ?? []
    : [];
  const popoverHolidayName = popoverState
    ? viewedYearHolidaysMap.get(popoverState.isoDate) ??
      computed.allHolidaysMap.get(popoverState.isoDate)
    : undefined;

  return (
    <div className="flex min-h-dvh flex-col bg-[#F5F5F7] text-[#1D1D1F] transition-colors duration-200 dark:bg-[#0D0D0F] dark:text-[#F5F5F7]">
      <TopBar
        mode={mode}
        onModeChange={setMode}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        syncCode={syncCode}
        syncStatus={syncStatus}
        onOpenSync={() => setSyncModalOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1800px] flex-1 px-3 py-3 sm:px-6 sm:py-4 lg:px-7 lg:py-4">
        {/* Desktop Section Heading above the 3-column grid */}
        <h1 className="mb-3 hidden font-[var(--font-display)] text-[19px] font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-[21px] lg:block">
          {currentSchedule.title}
        </h1>

        {/* Mobile Quick Controls (< lg): Left Period Drawer | Right Courses Drawer + Inline View/Filter Bar */}
        <div className="mb-3 space-y-2 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {/* Left Drawer Trigger: Período y fecha */}
            <button
              type="button"
              onClick={() => {
                setPopoverState(null);
                setLeftDrawerOpen(true);
              }}
              aria-expanded={leftDrawerOpen}
              aria-label="Abrir selector de período y fecha"
              className="cursor-pointer flex min-w-0 items-center justify-between gap-2 rounded-[15px] border border-black/[0.07] bg-white px-3 py-2.5 text-left shadow-[0_1px_8px_rgba(0,0,0,0.03)] transition-all active:scale-[0.98] dark:border-white/[0.09] dark:bg-[#1C1C1E]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#0071E3]/10 text-[#0071E3] dark:bg-[#0A84FF]/15 dark:text-[#409CFF]">
                  <SlidersHorizontal className="h-4 w-4" strokeWidth={2.2} />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-[var(--font-display)] text-[12.5px] font-semibold leading-tight text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-[13.5px]">
                    {mobilePeriodShortLabel}
                  </p>
                  <p
                    className={`tabular-nums mt-0.5 truncate text-[11px] leading-tight ${
                      hasStartDate
                        ? 'text-[#6E6E73] dark:text-[#A1A1A6]'
                        : 'font-medium text-[#0071E3] dark:text-[#409CFF]'
                    }`}
                  >
                    {hasStartDate && computed.firstExamIso && computed.lastExamIso
                      ? `${formatCompactDateEs(computed.firstExamIso)} – ${formatCompactDateEs(computed.lastExamIso)}`
                      : 'Elegir fecha inicio'}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
            </button>

            {/* Right Drawer Trigger: Mis materias */}
            <button
              type="button"
              onClick={() => {
                setPopoverState(null);
                setRightDrawerOpen(true);
              }}
              aria-expanded={rightDrawerOpen}
              aria-label="Abrir panel de Mis materias"
              className="cursor-pointer flex min-w-0 items-center justify-between gap-2 rounded-[15px] border border-black/[0.07] bg-white px-3 py-2.5 text-left shadow-[0_1px_8px_rgba(0,0,0,0.03)] transition-all active:scale-[0.98] dark:border-white/[0.09] dark:bg-[#1C1C1E]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${
                    activeConflicts.length > 0
                      ? 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                      : 'bg-black/[0.05] text-[#1D1D1F] dark:bg-white/[0.08] dark:text-[#F5F5F7]'
                  }`}
                >
                  {activeConflicts.length > 0 ? (
                    <AlertTriangle className="h-4 w-4" strokeWidth={2.2} />
                  ) : (
                    <BookOpen className="h-4 w-4" strokeWidth={2.1} />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-[var(--font-display)] text-[12.5px] font-semibold leading-tight text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-[13.5px]">
                    Mis materias
                  </p>
                  {activeConflicts.length > 0 && (
                    <p className="mt-0.5 truncate text-[11px] font-medium leading-tight text-amber-700 dark:text-amber-400">
                      {activeConflicts.length}{' '}
                      {activeConflicts.length === 1 ? 'choque' : 'choques'}
                    </p>
                  )}
                </div>
              </div>

              <ChevronRight className="h-4 w-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
            </button>
          </div>

          {/* Inline View Switcher + 1-Tap "Solo mías" Filter */}
          <div className="flex items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Modo de visualización"
              className="inline-flex items-center gap-0.5 rounded-[10px] bg-black/[0.055] p-0.5 dark:bg-white/[0.07]"
            >
              <button
                type="button"
                onClick={() => {
                  if (!hasStartDate) {
                    openPeriodDrawerAndFocusDate();
                    showToast('Elegí la fecha de inicio para ver el calendario');
                    return;
                  }
                  setViewPreference('calendario');
                }}
                aria-pressed={effectiveView === 'calendario'}
                className={`cursor-pointer inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium transition-all whitespace-nowrap ${
                  effectiveView === 'calendario'
                    ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:bg-[#2C2C2E] dark:text-[#F5F5F7]'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:text-[#F5F5F7]'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                Calendario
              </button>
              <button
                type="button"
                onClick={() => {
                  setPopoverState(null);
                  setViewPreference('perpetuo');
                }}
                aria-pressed={effectiveView === 'perpetuo'}
                className={`cursor-pointer inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium transition-all whitespace-nowrap ${
                  effectiveView === 'perpetuo'
                    ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:bg-[#2C2C2E] dark:text-[#F5F5F7]'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:text-[#F5F5F7]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Perpetuo
              </button>
            </div>

            <button
              type="button"
              onClick={() => setOnlyMine((prev) => !prev)}
              aria-pressed={onlyMine}
              className={`cursor-pointer inline-flex items-center justify-center rounded-[10px] border px-3 py-1.5 text-[12px] font-semibold transition-all active:scale-[0.97] whitespace-nowrap ${
                onlyMine
                  ? 'border-[#0071E3] bg-[#0071E3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.32)] dark:border-[#0A84FF] dark:bg-[#0A84FF] dark:shadow-[0_2px_8px_rgba(10,132,255,0.38)]'
                  : 'border-black/[0.07] bg-white font-medium text-[#515154] dark:border-white/[0.09] dark:bg-[#1C1C1E] dark:text-[#AEAEB2]'
              }`}
            >
              <span>Solo mis materias</span>
            </button>
          </div>
        </div>

        {/* 3-Column Workspace on Desktop, Calendar-First Single Column on Mobile */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[210px_minmax(0,1fr)_264px] xl:grid-cols-[224px_minmax(0,1fr)_278px]">
          <div className="hidden lg:block">
            <PeriodControlsSidebar
              mode={mode}
              semester={semester}
              partial={partial}
              examPeriod={examPeriod}
              startDate={currentStartDate}
              hasStartDate={hasStartDate}
              canOpenCalendar={hasStartDate}
              firstExamIso={computed.firstExamIso}
              lastExamIso={computed.lastExamIso}
              effectiveView={effectiveView}
              onSemesterChange={setSemester}
              onPartialChange={setPartial}
              onExamPeriodChange={setExamPeriod}
              onStartDateChange={handleStartDateChange}
              onViewChange={(view) => {
                if (view === 'perpetuo') setPopoverState(null);
                setViewPreference(view);
              }}
            />
          </div>

          <div className="min-w-0 space-y-3 sm:space-y-4">
            <AnimatePresence initial={false}>
              {activeConflicts.length > 0 && (
                <OverlapBanner
                  conflicts={activeConflicts}
                  canJumpToDate={hasStartDate}
                  onJumpToDate={handleJumpToDate}
                />
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              {effectiveView === 'calendario' ? (
                <motion.div
                  key={`calendar-${scheduleKey}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  <MonthlyCalendarView
                    year={calendarMonthState.year}
                    monthIndex={calendarMonthState.monthIndex}
                    computed={computed}
                    merged={mergedCalendar}
                    isItemSelected={isItemSelected}
                    onlyMine={onlyMine}
                    activePopoverDate={popoverState?.isoDate ?? null}
                    highlightedDate={highlightedDate}
                    onPrevMonth={handlePrevMonth}
                    onNextMonth={handleNextMonth}
                    onJumpToStartMonth={handleJumpToStartMonth}
                    onSelectDay={(isoDate, anchorRect) =>
                      setPopoverState((prev) =>
                        prev?.isoDate === isoDate ? null : { isoDate, anchorRect }
                      )
                    }
                    onShowAllCourses={() => setOnlyMine(false)}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key={`perpetuo-${scheduleKey}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  <PerpetualListView
                    days={computed.days}
                    selectedCourseIds={activeSelectedCourseIds}
                    onlyMine={onlyMine}
                    hasStartDate={hasStartDate}
                    onToggleCourse={handleToggleCourse}
                    onShowAllCourses={() => setOnlyMine(false)}
                    onOpenPeriodDrawer={openPeriodDrawerAndFocusDate}
                    onOpenCoursesDrawer={() => setRightDrawerOpen(true)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="hidden lg:block">
            <MyCoursesSidebar
              days={computed.days}
              selectedCourseIds={activeSelectedCourseIds}
              customEvaluations={customEvaluations}
              conflicts={activeConflicts}
              onlyMine={onlyMine}
              hasStartDate={hasStartDate}
              onOnlyMineChange={setOnlyMine}
              onToggleCourse={handleToggleCourse}
              onAddCustomEvaluation={handleAddCustomEvaluation}
              onRemoveCustomEvaluation={handleRemoveCustomEvaluation}
              onJumpToDate={handleJumpToDate}
              onClearSelected={handleClearSelected}
              onExportIcs={handleExportIcs}
            />
          </div>
        </div>
      </main>

      {/* Mobile Left Slide-Over Drawer: Período y fecha */}
      <AnimatePresence>
        {leftDrawerOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Seleccionar período y fecha"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setLeftDrawerOpen(false)}
              className="fixed inset-0 bg-black/35 backdrop-blur-[3px] dark:bg-black/60"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-[min(86vw,332px)] flex-col overflow-hidden rounded-r-[24px] border-r border-black/[0.08] bg-white shadow-[18px_0_48px_rgba(0,0,0,0.2)] dark:border-white/[0.1] dark:bg-[#1C1C1E] dark:shadow-[18px_0_48px_rgba(0,0,0,0.65)]"
            >
              <PeriodControlsSidebar
                isDrawer
                onClose={() => setLeftDrawerOpen(false)}
                mode={mode}
                semester={semester}
                partial={partial}
                examPeriod={examPeriod}
                startDate={currentStartDate}
                hasStartDate={hasStartDate}
                canOpenCalendar={hasStartDate}
                firstExamIso={computed.firstExamIso}
                lastExamIso={computed.lastExamIso}
                effectiveView={effectiveView}
                onSemesterChange={setSemester}
                onPartialChange={setPartial}
                onExamPeriodChange={setExamPeriod}
                onStartDateChange={handleStartDateChange}
                onViewChange={(view) => {
                  if (view === 'perpetuo') setPopoverState(null);
                  setViewPreference(view);
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Right Slide-Over Drawer: Mis materias */}
      <AnimatePresence>
        {rightDrawerOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-end lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mis materias"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setRightDrawerOpen(false)}
              className="fixed inset-0 bg-black/35 backdrop-blur-[3px] dark:bg-black/60"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-[min(90vw,376px)] flex-col overflow-hidden rounded-l-[24px] border-l border-black/[0.08] bg-white shadow-[-18px_0_48px_rgba(0,0,0,0.2)] dark:border-white/[0.1] dark:bg-[#1C1C1E] dark:shadow-[-18px_0_48px_rgba(0,0,0,0.65)]"
            >
              <MyCoursesSidebar
                isDrawer
                onClose={() => setRightDrawerOpen(false)}
                days={computed.days}
                selectedCourseIds={activeSelectedCourseIds}
                customEvaluations={customEvaluations}
                conflicts={activeConflicts}
                onlyMine={onlyMine}
                hasStartDate={hasStartDate}
                onOnlyMineChange={setOnlyMine}
                onToggleCourse={handleToggleCourse}
                onAddCustomEvaluation={handleAddCustomEvaluation}
                onRemoveCustomEvaluation={handleRemoveCustomEvaluation}
                onJumpToDate={handleJumpToDate}
                onClearSelected={handleClearSelected}
                onExportIcs={handleExportIcs}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Clean production footer */}
      <footer className="mt-auto border-t border-black/[0.05] bg-white/50 dark:border-white/[0.07] dark:bg-[#1C1C1E]/50">
        <div className="mx-auto flex max-w-[1800px] flex-col items-center justify-center gap-0.5 px-4 py-2 text-center text-[10.5px] leading-tight sm:flex-row sm:flex-wrap sm:justify-between sm:gap-2 sm:py-2.5 sm:text-left sm:text-[11.5px] text-[#86868B] dark:text-[#8E8E93] sm:px-6 lg:px-7">
          <span>
            Rindo · Facultad de Ingeniería (FING · UdelaR)
          </span>
          <span>
            Parciales (Res. 808/25) · Exámenes (Perpetuo Bedelía)
          </span>
        </div>
      </footer>

      {/* Day Detail Popover */}
      <AnimatePresence>
        {popoverState && (
          <DayPopover
            isoDate={popoverState.isoDate}
            anchorRect={popoverState.anchorRect}
            dayBadges={popoverDayBadges}
            isMultiPeriod={isMultiPeriod}
            holidayName={popoverHolidayName}
            items={popoverItems}
            isItemSelected={isItemSelected}
            onToggleCourse={handleToggleCourse}
            onUpdateCustomEvaluation={handleUpdateCustomEvaluation}
            onUpdateCourseDetails={handleUpdateCourseDetails}
            onRemoveCustomEvaluation={handleRemoveCustomEvaluation}
            onClose={handleClosePopover}
          />
        )}
      </AnimatePresence>

      {/* Cloud Sync Modal */}
      <AnimatePresence>
        {syncModalOpen && (
          <SyncModal
            syncCode={syncCode}
            syncStatus={syncStatus}
            syncError={syncError}
            lastSyncedAt={lastSyncedAt}
            isConfigured={isSyncConfigured}
            onCreateCode={handleCreateSyncCode}
            onLookupCode={(code) => fetchSyncSnapshot(code)}
            onLinkSnapshot={handleLinkSnapshot}
            onSyncNow={handleSyncNow}
            onUnlink={handleUnlinkSync}
            onClose={() => setSyncModalOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Subtle macOS Confirmation Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#1D1D1F]/92 px-4 py-2.5 text-[13px] font-medium text-white shadow-[0_10px_30px_rgba(0,0,0,0.2)] backdrop-blur-md dark:border dark:border-white/[0.12] dark:bg-[#2C2C2E]/95"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
