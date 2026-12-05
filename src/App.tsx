import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, List } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DayPopover } from './components/DayPopover';
import { MonthlyCalendarView } from './components/MonthlyCalendarView';
import { MyCoursesSidebar } from './components/MyCoursesSidebar';
import { OverlapBanner } from './components/OverlapBanner';
import { PerpetualListView } from './components/PerpetualListView';
import { TopBar } from './components/TopBar';
import {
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
  computeMergedCalendars,
  computeScheduleDates,
  downloadIcsFile,
  findMergedOverlaps,
  findSelectedOverlaps,
  generateIcsContent,
  generateMergedIcsContent,
  getSelectionGroupKey,
  getUruguayHolidaysForYears,
  parseIsoDate,
  type SelectionGroupKey,
  type SyncedCalendarItem,
} from './utils/uruguayCalendar';

const STORAGE_KEY = 'calendario-fing-v1';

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

      const startDateBySchedule: Partial<Record<ScheduleKey, string>> = {};
      if (parsed.startDateBySchedule && typeof parsed.startDateBySchedule === 'object') {
        const rawDates = parsed.startDateBySchedule as Record<string, unknown>;
        for (const [key, val] of Object.entries(rawDates)) {
          if (typeof val !== 'string') continue;
          const mappedKey = (key === 'examenes-agosto' ? 'examenes-julio' : key) as ScheduleKey;
          if (mappedKey in SCHEDULES) {
            startDateBySchedule[mappedKey] = val;
          }
        }
      }

      return {
        mode: parsed.mode === 'examenes' ? 'examenes' : 'parciales',
        semester: parsed.semester === 2 ? 2 : 1,
        partial: parsed.partial === 2 ? 2 : 1,
        examPeriod:
          parsed.examPeriod === 'julio' || (parsed.examPeriod as string) === 'agosto'
            ? 'julio'
            : parsed.examPeriod === 'diciembre'
              ? 'diciembre'
              : 'febrero',
        selectedByGroup: defaults,
        startDateBySchedule,
      };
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
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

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
    (item: SyncedCalendarItem) =>
      selectedSetsByGroup[getSelectionGroupKey(item.scheduleKey)].has(item.id),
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
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [mode, semester, partial, examPeriod, selectedByGroup, startDateBySchedule]);

  const validStartDate = isPlausibleStartDate(currentStartDate) ? currentStartDate : null;

  // Compute real dates from perpetual schedule (always skipping Sundays & Uruguay holidays)
  const computed = useMemo(
    () => computeScheduleDates(currentSchedule.items, validStartDate),
    [currentSchedule.items, validStartDate]
  );

  // Merge all periods that have a start date loaded so they appear synchronized on the monthly calendar
  const mergedCalendar = useMemo(
    () => computeMergedCalendars(SCHEDULES, startDateBySchedule, scheduleKey),
    [startDateBySchedule, scheduleKey]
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

  // Detect overlaps among selected courses (for current period & across synced periods)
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

  const bannerConflicts =
    effectiveView === 'calendario' && isMultiPeriod ? mergedConflicts : sidebarConflicts;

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

  const handleClearSelected = () => {
    setSelectedByGroup((prev) => ({
      ...prev,
      [activeGroupKey]: [],
    }));
    if (onlyMine) setOnlyMine(false);
  };

  const handleSelectSyncedPeriod = (targetKey: ScheduleKey, firstExamIso: string) => {
    setPopoverState(null);
    if (targetKey.startsWith('parciales-')) {
      setMode('parciales');
      setSemester(targetKey.includes('-s2-') ? 2 : 1);
      setPartial(targetKey.endsWith('-p2') ? 2 : 1);
    } else {
      setMode('examenes');
      if (targetKey === 'examenes-julio') setExamPeriod('julio');
      else if (targetKey === 'examenes-diciembre') setExamPeriod('diciembre');
      else setExamPeriod('febrero');
    }
    const d = parseIsoDate(firstExamIso);
    if (d) {
      setCalendarMonthState({ year: d.getFullYear(), monthIndex: d.getMonth() });
    }
    setViewPreference('calendario');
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
    const targetIso = computed.firstExamIso ?? currentStartDate;
    const d = parseIsoDate(targetIso);
    if (d) {
      setCalendarMonthState({ year: d.getFullYear(), monthIndex: d.getMonth() });
    }
  };

  const handleJumpToDate = (isoDate: string) => {
    const d = parseIsoDate(isoDate);
    if (!d) return;
    setPopoverState(null);
    setCalendarMonthState({ year: d.getFullYear(), monthIndex: d.getMonth() });
    setViewPreference('calendario');
    setHighlightedDate(isoDate);
    setPendingJumpIso(isoDate);
  };

  const handleExportIcs = () => {
    if (!hasStartDate) return;
    if (effectiveView === 'calendario' && isMultiPeriod) {
      const content = generateMergedIcsContent(
        'Rindo - Calendario sincronizado',
        mergedCalendar.dateToItems,
        isItemSelected
      );
      downloadIcsFile('rindo-calendario-sincronizado.ics', content);
      showToast('Calendario sincronizado exportado en formato .ics');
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
    <div className="flex min-h-screen flex-col bg-[#F5F5F7] text-[#1D1D1F]">
      <TopBar
        mode={mode}
        onModeChange={setMode}
        startDate={currentStartDate}
        onStartDateChange={handleStartDateChange}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:py-7">
        {/* Centered Primary Period Selectors */}
        <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
          {mode === 'parciales' ? (
            <>
              <div
                role="group"
                aria-label="Semestre"
                className="inline-flex items-center gap-1 rounded-[14px] border border-black/[0.07] bg-white p-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.04)]"
              >
                <button
                  type="button"
                  onClick={() => setSemester(1)}
                  aria-pressed={semester === 1}
                  className={`cursor-pointer rounded-[10px] px-4.5 py-2 text-[14px] font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap ${
                    semester === 1
                      ? 'bg-[#1D1D1F] text-white shadow-[0_2px_6px_rgba(0,0,0,0.16)]'
                      : 'text-[#515154] hover:bg-black/[0.04] hover:text-[#1D1D1F]'
                  }`}
                >
                  1er Semestre
                </button>
                <button
                  type="button"
                  onClick={() => setSemester(2)}
                  aria-pressed={semester === 2}
                  className={`cursor-pointer rounded-[10px] px-4.5 py-2 text-[14px] font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap ${
                    semester === 2
                      ? 'bg-[#1D1D1F] text-white shadow-[0_2px_6px_rgba(0,0,0,0.16)]'
                      : 'text-[#515154] hover:bg-black/[0.04] hover:text-[#1D1D1F]'
                  }`}
                >
                  2do Semestre
                </button>
              </div>

              <div
                role="group"
                aria-label="Instancia de parcial"
                className="inline-flex items-center gap-1 rounded-[14px] border border-black/[0.07] bg-white p-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.04)]"
              >
                <button
                  type="button"
                  onClick={() => setPartial(1)}
                  aria-pressed={partial === 1}
                  className={`cursor-pointer rounded-[10px] px-4.5 py-2 text-[14px] font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap ${
                    partial === 1
                      ? 'bg-[#1D1D1F] text-white shadow-[0_2px_6px_rgba(0,0,0,0.16)]'
                      : 'text-[#515154] hover:bg-black/[0.04] hover:text-[#1D1D1F]'
                  }`}
                >
                  1er Parcial
                </button>
                <button
                  type="button"
                  onClick={() => setPartial(2)}
                  aria-pressed={partial === 2}
                  className={`cursor-pointer rounded-[10px] px-4.5 py-2 text-[14px] font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap ${
                    partial === 2
                      ? 'bg-[#1D1D1F] text-white shadow-[0_2px_6px_rgba(0,0,0,0.16)]'
                      : 'text-[#515154] hover:bg-black/[0.04] hover:text-[#1D1D1F]'
                  }`}
                >
                  2do Parcial
                </button>
              </div>
            </>
          ) : (
            <div
              role="group"
              aria-label="Período de exámenes"
              className="inline-flex items-center gap-1 rounded-[14px] border border-black/[0.07] bg-white p-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.04)]"
            >
              {(
                [
                  ['febrero', 'Febrero'],
                  ['julio', 'Julio'],
                  ['diciembre', 'Diciembre'],
                ] as Array<[ExamPeriod, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setExamPeriod(key)}
                  aria-pressed={examPeriod === key}
                  className={`cursor-pointer rounded-[10px] px-5 py-2 text-[14px] font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap ${
                    examPeriod === key
                      ? 'bg-[#1D1D1F] text-white shadow-[0_2px_6px_rgba(0,0,0,0.16)]'
                      : 'text-[#515154] hover:bg-black/[0.04] hover:text-[#1D1D1F]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Section Heading + View Switch */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-[var(--font-display)] text-[22px] font-semibold tracking-[-0.025em] text-[#1D1D1F] sm:text-[24px]">
            {currentSchedule.title}
          </h1>

          {/* Two-state view switcher available whenever a start date is loaded */}
          {hasStartDate && (
            <div
              role="group"
              aria-label="Modo de visualización"
              className="inline-flex items-center rounded-[10px] bg-black/[0.05] p-1"
            >
              <button
                type="button"
                onClick={() => setViewPreference('calendario')}
                className={`cursor-pointer inline-flex items-center gap-1.5 rounded-[7.5px] px-3 py-1.5 text-[12.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                  effectiveView === 'calendario'
                    ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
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
                className={`cursor-pointer inline-flex items-center gap-1.5 rounded-[7.5px] px-3 py-1.5 text-[12.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                  effectiveView === 'perpetuo'
                    ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Perpetuo
              </button>
            </div>
          )}
        </div>

        {/* Main Workspace Split: Focal Calendar / Perpetual List + Fixed Sidebar */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1 space-y-4">
            <AnimatePresence initial={false}>
              {bannerConflicts.length > 0 && (
                <OverlapBanner
                  conflicts={bannerConflicts}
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
                    activeScheduleKey={scheduleKey}
                    isItemSelected={isItemSelected}
                    onlyMine={onlyMine}
                    activePopoverDate={popoverState?.isoDate ?? null}
                    highlightedDate={highlightedDate}
                    onPrevMonth={handlePrevMonth}
                    onNextMonth={handleNextMonth}
                    onJumpToStartMonth={handleJumpToStartMonth}
                    onSelectSyncedPeriod={handleSelectSyncedPeriod}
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
                    startDate={currentStartDate}
                    onStartDateChange={handleStartDateChange}
                    onToggleCourse={handleToggleCourse}
                    onShowAllCourses={() => setOnlyMine(false)}
                    onOpenCalendar={() => setViewPreference('calendario')}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <MyCoursesSidebar
            days={computed.days}
            selectedCourseIds={activeSelectedCourseIds}
            conflicts={sidebarConflicts}
            onlyMine={onlyMine}
            hasStartDate={hasStartDate}
            onOnlyMineChange={setOnlyMine}
            onToggleCourse={handleToggleCourse}
            onClearSelected={handleClearSelected}
            onExportIcs={handleExportIcs}
          />
        </div>
      </main>

      {/* Clean production footer */}
      <footer className="mt-auto border-t border-black/[0.05] bg-white/50">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-[12px] text-[#86868B] sm:px-6">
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
            onClose={handleClosePopover}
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
            className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#1D1D1F]/92 px-4 py-2.5 text-[13px] font-medium text-white shadow-[0_10px_30px_rgba(0,0,0,0.2)] backdrop-blur-md"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
