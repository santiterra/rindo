import {
  COURSE_PALETTES,
  SCHEDULES,
  type EvaluationMode,
  type ExamPeriod,
  type PartialNumber,
  type ScheduleKey,
  type Semester,
} from '../data/calendarioPerpetuo';
import {
  parseIsoDate,
  type CourseDetailsOverride,
  type CustomEvaluation,
  type SelectionGroupKey,
} from './uruguayCalendar';

export interface SyncStatePayload {
  mode: EvaluationMode;
  semester: Semester;
  partial: PartialNumber;
  examPeriod: ExamPeriod;
  selectedByGroup: Record<SelectionGroupKey, string[]>;
  startDateBySchedule: Partial<Record<ScheduleKey, string>>;
  customEvaluations: CustomEvaluation[];
  courseOverrides: Record<string, CourseDetailsOverride>;
}

export interface SyncSnapshot {
  code: string;
  payload: SyncStatePayload;
  updatedAt: number;
}

export interface SyncStateSummary {
  totalCourses: number;
  activePeriodsCount: number;
  customEvaluationsCount: number;
  overridesCount: number;
}

export class SyncConflictError extends Error {
  readonly remote: SyncSnapshot;

  constructor(remote: SyncSnapshot, message = 'Hay cambios más recientes en la nube.') {
    super(message);
    this.name = 'SyncConflictError';
    this.remote = remote;
  }
}

const SELECTION_GROUP_KEYS: SelectionGroupKey[] = [
  'parciales-s1',
  'parciales-s2',
  'examenes-febrero',
  'examenes-julio',
  'examenes-diciembre',
];

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const SAFE_ID_RE = /^[a-zA-Z0-9:_-]{1,64}$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const MAX_SELECTED_PER_GROUP = 80;
const MAX_CUSTOM_EVALUATIONS = 100;
const MAX_COURSE_OVERRIDES = 150;
const MAX_NAME_LEN = 120;
const MAX_TYPE_LEN = 60;
const MAX_ROOM_LEN = 120;
const MAX_DURATION_MINUTES = 1440;

// Matches the 32-character unambiguous alphabet used by the Cloudflare Worker.
// Accepts both legacy 6-char codes and new 8-char codes.
export const SYNC_CODE_REGEX = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6,8}$/;

export function normalizeSyncCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function isValidSyncCode(raw: string): boolean {
  const clean = normalizeSyncCode(raw);
  return (clean.length === 6 || clean.length === 8) && SYNC_CODE_REGEX.test(clean);
}

export function formatSyncCode(raw: string): string {
  const clean = normalizeSyncCode(raw).slice(0, 8);
  if (clean.length <= 3) return clean;
  if (clean.length <= 6) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  return `${clean.slice(0, 4)}-${clean.slice(4)}`;
}

export function maskSyncCode(raw: string): string {
  const clean = normalizeSyncCode(raw);
  return clean.length <= 6 ? '•••-•••' : '••••-••••';
}

function isPlausibleIso(iso: string): boolean {
  const parsed = parseIsoDate(iso);
  return Boolean(parsed && parsed.getFullYear() >= 2000 && parsed.getFullYear() <= 2100);
}

function sanitizeTime(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return TIME_RE.test(trimmed) ? trimmed : undefined;
}

function sanitizeDuration(value: unknown): number | undefined {
  if (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= MAX_DURATION_MINUTES
  ) {
    return Math.round(value);
  }
  return undefined;
}

function sanitizeOptionalText(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

export function sanitizeSyncPayload(raw: unknown): SyncStatePayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  const selectedByGroup: Record<SelectionGroupKey, string[]> = {
    'parciales-s1': [],
    'parciales-s2': [],
    'examenes-febrero': [],
    'examenes-julio': [],
    'examenes-diciembre': [],
  };

  if (obj.selectedByGroup && typeof obj.selectedByGroup === 'object' && !Array.isArray(obj.selectedByGroup)) {
    const rawGroups = obj.selectedByGroup as Record<string, unknown>;
    for (const key of SELECTION_GROUP_KEYS) {
      const list = rawGroups[key];
      if (Array.isArray(list)) {
        const deduped = Array.from(
          new Set(
            list
              .filter((id): id is string => typeof id === 'string')
              .map((id) => id.trim())
              .filter((id) => SAFE_ID_RE.test(id))
          )
        );
        selectedByGroup[key] = deduped.slice(0, MAX_SELECTED_PER_GROUP);
      }
    }
  }

  const startDateBySchedule: Partial<Record<ScheduleKey, string>> = {};
  if (
    obj.startDateBySchedule &&
    typeof obj.startDateBySchedule === 'object' &&
    !Array.isArray(obj.startDateBySchedule)
  ) {
    const rawDates = obj.startDateBySchedule as Record<string, unknown>;
    for (const [key, val] of Object.entries(rawDates)) {
      if (FORBIDDEN_KEYS.has(key)) continue;
      if (typeof val !== 'string' || !isPlausibleIso(val)) continue;
      const mappedKey = (key === 'examenes-agosto' ? 'examenes-julio' : key) as ScheduleKey;
      if (Object.prototype.hasOwnProperty.call(SCHEDULES, mappedKey)) {
        startDateBySchedule[mappedKey] = val;
      }
    }
  }

  const customEvaluations: CustomEvaluation[] = [];
  if (Array.isArray(obj.customEvaluations)) {
    for (const entry of obj.customEvaluations) {
      if (customEvaluations.length >= MAX_CUSTOM_EVALUATIONS) break;
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const rec = entry as Record<string, unknown>;
      if (
        typeof rec.id !== 'string' ||
        !SAFE_ID_RE.test(rec.id) ||
        typeof rec.name !== 'string' ||
        typeof rec.evaluationType !== 'string' ||
        typeof rec.isoDate !== 'string' ||
        !isPlausibleIso(rec.isoDate)
      ) {
        continue;
      }

      const name = rec.name.trim().slice(0, MAX_NAME_LEN);
      const evaluationType = rec.evaluationType.trim().slice(0, MAX_TYPE_LEN);
      if (!name || !evaluationType) continue;

      customEvaluations.push({
        id: rec.id,
        name,
        evaluationType,
        isoDate: rec.isoDate,
        colorIndex:
          typeof rec.colorIndex === 'number' && Number.isFinite(rec.colorIndex)
            ? Math.abs(Math.floor(rec.colorIndex)) % COURSE_PALETTES.length
            : customEvaluations.length % COURSE_PALETTES.length,
        startTime: sanitizeTime(rec.startTime),
        durationMinutes: sanitizeDuration(rec.durationMinutes),
        endTime: sanitizeTime(rec.endTime),
        room: sanitizeOptionalText(rec.room, MAX_ROOM_LEN),
      });
    }
  }

  const courseOverrides: Record<string, CourseDetailsOverride> = {};
  if (
    obj.courseOverrides &&
    typeof obj.courseOverrides === 'object' &&
    !Array.isArray(obj.courseOverrides)
  ) {
    let count = 0;
    for (const [key, val] of Object.entries(obj.courseOverrides as Record<string, unknown>)) {
      if (count >= MAX_COURSE_OVERRIDES) break;
      if (FORBIDDEN_KEYS.has(key) || !SAFE_ID_RE.test(key)) continue;
      if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
      const rec = val as Record<string, unknown>;
      const startTime = sanitizeTime(rec.startTime);
      const durationMinutes = sanitizeDuration(rec.durationMinutes);
      const room = sanitizeOptionalText(rec.room, MAX_ROOM_LEN);
      if (startTime || durationMinutes || room) {
        courseOverrides[key] = { startTime, durationMinutes, room };
        count += 1;
      }
    }
  }

  return {
    mode: obj.mode === 'examenes' ? 'examenes' : 'parciales',
    semester: obj.semester === 2 ? 2 : 1,
    partial: obj.partial === 2 ? 2 : 1,
    examPeriod:
      obj.examPeriod === 'julio' || obj.examPeriod === 'agosto'
        ? 'julio'
        : obj.examPeriod === 'diciembre'
          ? 'diciembre'
          : 'febrero',
    selectedByGroup,
    startDateBySchedule,
    customEvaluations,
    courseOverrides,
  };
}

export function mergeSyncState(
  current: SyncStatePayload,
  incoming: SyncStatePayload
): SyncStatePayload {
  const mergedGroups: Record<SelectionGroupKey, string[]> = {
    'parciales-s1': Array.from(
      new Set([...current.selectedByGroup['parciales-s1'], ...incoming.selectedByGroup['parciales-s1']])
    ).slice(0, MAX_SELECTED_PER_GROUP),
    'parciales-s2': Array.from(
      new Set([...current.selectedByGroup['parciales-s2'], ...incoming.selectedByGroup['parciales-s2']])
    ).slice(0, MAX_SELECTED_PER_GROUP),
    'examenes-febrero': Array.from(
      new Set([
        ...current.selectedByGroup['examenes-febrero'],
        ...incoming.selectedByGroup['examenes-febrero'],
      ])
    ).slice(0, MAX_SELECTED_PER_GROUP),
    'examenes-julio': Array.from(
      new Set([
        ...current.selectedByGroup['examenes-julio'],
        ...incoming.selectedByGroup['examenes-julio'],
      ])
    ).slice(0, MAX_SELECTED_PER_GROUP),
    'examenes-diciembre': Array.from(
      new Set([
        ...current.selectedByGroup['examenes-diciembre'],
        ...incoming.selectedByGroup['examenes-diciembre'],
      ])
    ).slice(0, MAX_SELECTED_PER_GROUP),
  };

  const mergedStartDates: Partial<Record<ScheduleKey, string>> = {
    ...current.startDateBySchedule,
    ...incoming.startDateBySchedule,
  };

  const customSeen = new Set<string>();
  const mergedCustom: CustomEvaluation[] = [];
  const pushUniqueCustom = (ev: CustomEvaluation) => {
    if (mergedCustom.length >= MAX_CUSTOM_EVALUATIONS) return;
    const fingerprint = `${ev.isoDate}|${ev.name.toLowerCase()}|${ev.evaluationType.toLowerCase()}`;
    if (customSeen.has(ev.id) || customSeen.has(fingerprint)) return;
    customSeen.add(ev.id);
    customSeen.add(fingerprint);
    mergedCustom.push(ev);
  };
  for (const ev of current.customEvaluations) pushUniqueCustom(ev);
  for (const ev of incoming.customEvaluations) pushUniqueCustom(ev);

  const mergedOverrides: Record<string, CourseDetailsOverride> = {};
  for (const [k, v] of Object.entries({ ...current.courseOverrides, ...incoming.courseOverrides })) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    mergedOverrides[k] = v;
  }

  return {
    mode: incoming.mode,
    semester: incoming.semester,
    partial: incoming.partial,
    examPeriod: incoming.examPeriod,
    selectedByGroup: mergedGroups,
    startDateBySchedule: mergedStartDates,
    customEvaluations: mergedCustom,
    courseOverrides: mergedOverrides,
  };
}

export function summarizeSyncState(payload: SyncStatePayload): SyncStateSummary {
  const uniqueCourses = new Set<string>();
  for (const key of SELECTION_GROUP_KEYS) {
    for (const id of payload.selectedByGroup[key]) {
      uniqueCourses.add(`${key}:${id}`);
    }
  }
  const activePeriodsCount = Object.values(payload.startDateBySchedule).filter(Boolean).length;
  return {
    totalCourses: uniqueCourses.size,
    activePeriodsCount,
    customEvaluationsCount: payload.customEvaluations.length,
    overridesCount: Object.keys(payload.courseOverrides).length,
  };
}

const DEFAULT_SYNC_API_URL = 'https://rindo-sync.santiterra.workers.dev';

export function getSyncApiBaseUrl(): string | null {
  const envUrl = (import.meta.env?.VITE_SYNC_API_URL as string | undefined)?.trim();
  const raw = envUrl || DEFAULT_SYNC_API_URL;
  const cleaned = raw.replace(/\/+$/, '');
  return cleaned.length > 0 ? cleaned : null;
}

export function getTurnstileSiteKey(): string | null {
  const raw = (import.meta.env?.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim();
  return raw && raw.length > 0 ? raw : null;
}

function resolveBaseUrl(override?: string): string {
  const base = (override ?? getSyncApiBaseUrl() ?? '').trim().replace(/\/+$/, '');
  if (!base) {
    throw new Error('La sincronización en la nube todavía no está configurada (falta VITE_SYNC_API_URL).');
  }
  return base;
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: unknown };
    if (typeof data.error === 'string' && data.error.trim()) {
      return data.error;
    }
  } catch {
    // ignore non-json error bodies
  }
  return fallback;
}

export interface CreateSyncOptions {
  baseUrl?: string;
  turnstileToken?: string;
}

export async function createSyncSession(
  payload: SyncStatePayload,
  options?: CreateSyncOptions | string
): Promise<{ code: string; updatedAt: number }> {
  const opts: CreateSyncOptions = typeof options === 'string' ? { baseUrl: options } : options ?? {};
  const url = `${resolveBaseUrl(opts.baseUrl)}/sync`;
  const body: Record<string, unknown> = { payload };
  if (opts.turnstileToken) {
    body.turnstileToken = opts.turnstileToken;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'No se pudo crear el código de sincronización.'));
  }

  const data = (await res.json()) as { code?: unknown; updatedAt?: unknown };
  if (typeof data.code !== 'string' || !isValidSyncCode(data.code)) {
    throw new Error('Respuesta inválida del servidor de sincronización.');
  }

  return {
    code: normalizeSyncCode(data.code),
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
  };
}

export async function fetchSyncSnapshot(
  rawCode: string,
  baseUrl?: string
): Promise<SyncSnapshot> {
  const code = normalizeSyncCode(rawCode);
  if (!isValidSyncCode(code)) {
    throw new Error('El código debe tener 6 u 8 caracteres alfanuméricos (ej. K7M9-P2QR).');
  }

  const url = `${resolveBaseUrl(baseUrl)}/sync/${code}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (res.status === 404) {
    throw new Error('No encontramos ningún cronograma con ese código.');
  }
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'No se pudo consultar el código de sincronización.'));
  }

  const data = (await res.json()) as {
    code?: unknown;
    payload?: unknown;
    updatedAt?: unknown;
  };
  const sanitized = sanitizeSyncPayload(data.payload);
  if (!sanitized) {
    throw new Error('Los datos guardados en ese código no son válidos.');
  }

  return {
    code,
    payload: sanitized,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
  };
}

export interface PushSyncOptions {
  baseUrl?: string;
  baseUpdatedAt?: number;
  keepalive?: boolean;
}

export async function pushSyncSnapshot(
  rawCode: string,
  payload: SyncStatePayload,
  options?: PushSyncOptions | string
): Promise<{ code: string; updatedAt: number }> {
  const opts: PushSyncOptions = typeof options === 'string' ? { baseUrl: options } : options ?? {};
  const code = normalizeSyncCode(rawCode);
  if (!isValidSyncCode(code)) {
    throw new Error('Código de sincronización inválido.');
  }

  const url = `${resolveBaseUrl(opts.baseUrl)}/sync/${code}`;
  const body: Record<string, unknown> = { payload };
  if (typeof opts.baseUpdatedAt === 'number' && Number.isFinite(opts.baseUpdatedAt)) {
    body.baseUpdatedAt = opts.baseUpdatedAt;
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: opts.keepalive,
  });

  if (res.status === 409) {
    try {
      const data = (await res.json()) as {
        error?: unknown;
        payload?: unknown;
        updatedAt?: unknown;
      };
      const sanitized = sanitizeSyncPayload(data.payload);
      if (sanitized && typeof data.updatedAt === 'number') {
        throw new SyncConflictError(
          { code, payload: sanitized, updatedAt: data.updatedAt },
          typeof data.error === 'string' ? data.error : undefined
        );
      }
    } catch (err) {
      if (err instanceof SyncConflictError) throw err;
    }
    throw new Error('Conflicto de versión al sincronizar. Volvé a intentar.');
  }

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'No se pudieron guardar los cambios en la nube.'));
  }

  const data = (await res.json()) as { updatedAt?: unknown };
  return {
    code,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
  };
}
