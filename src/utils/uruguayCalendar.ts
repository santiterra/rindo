import type {
  PerpetualCourseItem,
  ScheduleKey,
  ScheduleMetadata,
} from '../data/calendarioPerpetuo';

export interface HolidayInfo {
  iso: string;
  name: string;
}

export interface ResolvedDaySchedule {
  perpetualDay: number;
  isoDate: string | null; // YYYY-MM-DD when startDate is set
  items: PerpetualCourseItem[];
}

export interface OverlapConflict {
  perpetualDay: number;
  isoDate: string | null;
  courses: PerpetualCourseItem[];
}

export interface ComputedScheduleResult {
  days: ResolvedDaySchedule[];
  dateToPerpetualDay: Map<string, number>;
  perpetualDayToDate: Map<number, string>;
  dateToItems: Map<string, PerpetualCourseItem[]>;
  holidaysInRange: HolidayInfo[];
  allHolidaysMap: Map<string, string>;
  firstExamIso: string | null;
  lastExamIso: string | null;
}

export interface CalendarGridCell {
  iso: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isSunday: boolean;
  isToday: boolean;
}

/**
 * Parse YYYY-MM-DD into a local Date set to noon to prevent DST / UTC off-by-one bugs.
 */
export function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function toIsoDate(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12, 0, 0, 0);
}

/**
 * Anonymous Gregorian algorithm (Meeus/Jones/Butcher) for Easter Sunday.
 */
export function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = March, 4 = April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

/**
 * Applies Uruguay Ley 16.805 / Ley 17.414 holiday shifting rules for movable civic holidays
 * (April 19, May 18, October 12).
 *
 * @param year Full calendar year (e.g. 2026)
 * @param month 1-based month (1 = January .. 12 = December)
 * @param day Day of month (1..31)
 */
export function applyLey16805Shift(year: number, month: number, day: number): Date {
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  const dayOfWeek = date.getDay();

  switch (dayOfWeek) {
    case 2: // Tuesday -> previous Monday
      return addDays(date, -1);
    case 3: // Wednesday -> previous Monday
      return addDays(date, -2);
    case 4: // Thursday -> next Monday
      return addDays(date, 4);
    case 5: // Friday -> next Monday
      return addDays(date, 3);
    default: // Saturday (6), Sunday (0), Monday (1) -> unchanged
      return date;
  }
}

/**
 * Returns a map of YYYY-MM-DD -> Holiday Name for Uruguay, including:
 * - Fixed non-movable national holidays
 * - Ley 16.805 / Ley 17.414 shifted holidays (Apr 19, May 18, Oct 12)
 * - Easter-based movable holidays (Carnaval & Semana de Turismo)
 *
 * When two holidays land on the same date (e.g., Apr 19 coinciding with Semana de Turismo),
 * both names are preserved cleanly separated by " / ".
 */
export function getUruguayHolidaysMap(year: number): Map<string, string> {
  const map = new Map<string, string>();

  const addHoliday = (iso: string, name: string) => {
    const existing = map.get(iso);
    map.set(iso, existing ? `${existing} / ${name}` : name);
  };

  const addFixed = (month: number, day: number, name: string) => {
    const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    addHoliday(iso, name);
  };

  // Fixed non-movable national holidays in Uruguay
  addFixed(1, 1, 'Año Nuevo');
  addFixed(1, 6, 'Día de los Reyes');
  addFixed(5, 1, 'Día de los Trabajadores');
  addFixed(6, 19, 'Natalicio de Artigas');
  addFixed(7, 18, 'Jura de la Constitución');
  addFixed(8, 25, 'Declaratoria de la Independencia');
  addFixed(11, 2, 'Día de los Difuntos');
  addFixed(12, 25, 'Navidad');

  // Ley 16.805 / Ley 17.414 movable holidays
  const ley16805Holidays: ReadonlyArray<readonly [number, number, string]> = [
    [4, 19, 'Desembarco de los 33 Orientales'],
    [5, 18, 'Batalla de Las Piedras'],
    [10, 12, 'Día de la Diversidad Cultural'],
  ];
  for (const [month, day, name] of ley16805Holidays) {
    const shiftedDate = applyLey16805Shift(year, month, day);
    addHoliday(toIsoDate(shiftedDate), name);
  }

  // Easter-based movable holidays (Carnaval & Semana de Turismo / UdelaR receso)
  const easter = getEasterSunday(year);
  addHoliday(toIsoDate(addDays(easter, -48)), 'Lunes de Carnaval');
  addHoliday(toIsoDate(addDays(easter, -47)), 'Martes de Carnaval');

  const turismoDays: ReadonlyArray<readonly [number, string]> = [
    [-6, 'Semana de Turismo (Lunes)'],
    [-5, 'Semana de Turismo (Martes)'],
    [-4, 'Semana de Turismo (Miércoles)'],
    [-3, 'Jueves de Turismo'],
    [-2, 'Viernes de Turismo'],
    [-1, 'Sábado de Turismo'],
  ];
  for (const [offset, label] of turismoDays) {
    addHoliday(toIsoDate(addDays(easter, offset)), label);
  }

  return map;
}

export function getUruguayHolidaysForYears(years: number[]): Map<string, string> {
  const combined = new Map<string, string>();
  const uniqueYears = new Set(years);
  for (const year of uniqueYears) {
    const yearMap = getUruguayHolidaysMap(year);
    yearMap.forEach((name, iso) => {
      const existing = combined.get(iso);
      combined.set(iso, existing ? `${existing} / ${name}` : name);
    });
  }
  return combined;
}

function compareCoursesWithinDay(a: PerpetualCourseItem, b: PerpetualCourseItem): number {
  if (a.startTime && b.startTime) {
    const timeCmp = a.startTime.localeCompare(b.startTime);
    if (timeCmp !== 0) return timeCmp;
  } else if (a.startTime) {
    return -1;
  } else if (b.startTime) {
    return 1;
  }
  return a.name.localeCompare(b.name, 'es');
}

/**
 * Projects perpetual days (Día 1, Día 2, ...) onto real calendar dates starting from startDateIso,
 * ALWAYS skipping Sundays and Uruguay public holidays automatically.
 */
export function computeScheduleDates(
  items: PerpetualCourseItem[],
  startDateIso: string | null
): ComputedScheduleResult {
  const maxPerpetualDay = items.reduce((max, item) => Math.max(max, item.perpetualDay), 0);
  const groupedByPerpetualDay = new Map<number, PerpetualCourseItem[]>();
  for (let d = 1; d <= maxPerpetualDay; d++) {
    groupedByPerpetualDay.set(d, []);
  }
  for (const item of items) {
    const bucket = groupedByPerpetualDay.get(item.perpetualDay) ?? [];
    bucket.push(item);
    groupedByPerpetualDay.set(item.perpetualDay, bucket);
  }

  // Sort items within each day by startTime if present, then alphabetically by name (es)
  groupedByPerpetualDay.forEach((list) => {
    list.sort(compareCoursesWithinDay);
  });

  const dateToPerpetualDay = new Map<string, number>();
  const perpetualDayToDate = new Map<number, string>();
  const dateToItems = new Map<string, PerpetualCourseItem[]>();
  const holidaysInRange: HolidayInfo[] = [];

  const parsedStart = startDateIso ? parseIsoDate(startDateIso) : null;
  const referenceYear = parsedStart ? parsedStart.getFullYear() : new Date().getFullYear();
  const loadedYears = new Set<number>([referenceYear - 1, referenceYear, referenceYear + 1]);
  const allHolidaysMap = getUruguayHolidaysForYears(Array.from(loadedYears));

  let firstExamIso: string | null = null;
  let lastExamIso: string | null = null;

  if (parsedStart && maxPerpetualDay > 0) {
    let cursor = parsedStart;
    let assignedDay = 1;
    const seenHolidays = new Set<string>();

    while (assignedDay <= maxPerpetualDay) {
      const cursorYear = cursor.getFullYear();
      if (!loadedYears.has(cursorYear)) {
        loadedYears.add(cursorYear);
        getUruguayHolidaysMap(cursorYear).forEach((name, iso) => {
          allHolidaysMap.set(iso, name);
        });
      }

      const iso = toIsoDate(cursor);
      const isSunday = cursor.getDay() === 0;
      const holidayName = allHolidaysMap.get(iso);

      if (holidayName && !seenHolidays.has(iso)) {
        seenHolidays.add(iso);
        holidaysInRange.push({ iso, name: holidayName });
      }

      if (!isSunday && !holidayName) {
        perpetualDayToDate.set(assignedDay, iso);
        dateToPerpetualDay.set(iso, assignedDay);
        const dayItems = groupedByPerpetualDay.get(assignedDay) ?? [];
        dateToItems.set(iso, dayItems);

        if (assignedDay === 1) firstExamIso = iso;
        if (assignedDay === maxPerpetualDay) lastExamIso = iso;

        assignedDay += 1;
      }

      cursor = addDays(cursor, 1);
    }
  }

  const days: ResolvedDaySchedule[] = [];
  for (let d = 1; d <= maxPerpetualDay; d++) {
    days.push({
      perpetualDay: d,
      isoDate: perpetualDayToDate.get(d) ?? null,
      items: groupedByPerpetualDay.get(d) ?? [],
    });
  }

  return {
    days,
    dateToPerpetualDay,
    perpetualDayToDate,
    dateToItems,
    holidaysInRange,
    allHolidaysMap,
    firstExamIso,
    lastExamIso,
  };
}

/**
 * Finds all days where 2 or more of the user's selected courses fall on the same day.
 */
export function findSelectedOverlaps(
  days: ResolvedDaySchedule[],
  selectedIds: Set<string>
): OverlapConflict[] {
  const conflicts: OverlapConflict[] = [];
  for (const day of days) {
    const selectedOnDay = day.items.filter((item) => selectedIds.has(item.id));
    if (selectedOnDay.length >= 2) {
      conflicts.push({
        perpetualDay: day.perpetualDay,
        isoDate: day.isoDate,
        courses: selectedOnDay,
      });
    }
  }
  return conflicts;
}

const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const MONTHS_SHORT_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

const WEEKDAYS_ES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

const WEEKDAYS_SHORT_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export function formatMonthYearEs(year: number, monthIndex: number): string {
  const month = MONTHS_ES[monthIndex] ?? '';
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${year}`;
}

export function formatLongDateEs(iso: string): string {
  const d = parseIsoDate(iso);
  if (!d) return iso;
  return `${WEEKDAYS_ES[d.getDay()]} ${d.getDate()} de ${MONTHS_ES[d.getMonth()]}`;
}

export function formatShortDateEs(iso: string): string {
  const d = parseIsoDate(iso);
  if (!d) return iso;
  return `${WEEKDAYS_SHORT_ES[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT_ES[d.getMonth()]}`;
}

export function formatCompactDateEs(iso: string): string {
  const d = parseIsoDate(iso);
  if (!d) return iso;
  return `${d.getDate()} ${MONTHS_SHORT_ES[d.getMonth()]}`;
}

/**
 * Generates a complete Monday-to-Sunday monthly grid (5 or 6 rows) for a given year & monthIndex (0-11).
 */
export function buildMonthGrid(year: number, monthIndex: number): CalendarGridCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  const lastOfMonth = new Date(year, monthIndex + 1, 0, 12, 0, 0, 0);

  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const totalDaysInMonth = lastOfMonth.getDate();
  const totalCells = Math.ceil((startOffset + totalDaysInMonth) / 7) * 7;

  const todayIso = toIsoDate(new Date());
  const cells: CalendarGridCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(year, monthIndex, 1 - startOffset + i, 12, 0, 0, 0);
    const iso = toIsoDate(cellDate);
    cells.push({
      iso,
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === monthIndex,
      isSunday: cellDate.getDay() === 0,
      isToday: iso === todayIso,
    });
  }

  return cells;
}

/**
 * Escapes RFC 5545 TEXT property values (`\`, `;`, `,`, and newlines).
 */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

const ICS_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function sanitizeIcsUidPart(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 80);
}

function formatIcsTime(time: string): string {
  const compact = time.replace(/:/g, '').trim();
  return compact.length === 4 ? `${compact}00` : compact;
}

function addOneHourTime(time: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time.trim());
  if (!match) return time;
  const totalMinutes = Math.min(23 * 60 + 59, Number(match[1]) * 60 + Number(match[2]) + 60);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Generates an RFC 5545 .ics calendar file for the user's selected courses.
 * Supports both timed events (with startTime/endTime in America/Montevideo)
 * and all-day perpetual calendar events (VALUE=DATE).
 */
export function generateIcsContent(
  scheduleTitle: string,
  days: ResolvedDaySchedule[],
  selectedIds: Set<string>
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rindo//Calendario Perpetuo FING UdelaR//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`Rindo - ${scheduleTitle}`)}`,
    'X-WR-TIMEZONE:America/Montevideo',
    'BEGIN:VTIMEZONE',
    'TZID:America/Montevideo',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:-0300',
    'TZOFFSETTO:-0300',
    'TZNAME:-03',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

  for (const day of days) {
    if (!day.isoDate) continue;
    const parsedDay = parseIsoDate(day.isoDate);
    if (!parsedDay) continue;

    const dateCompact = day.isoDate.replace(/-/g, '');
    const nextDateCompact = toIsoDate(addDays(parsedDay, 1)).replace(/-/g, '');

    for (const course of day.items) {
      if (!selectedIds.has(course.id)) continue;

      const uid = `fing-${sanitizeIcsUidPart(course.id)}-${dateCompact}@calendario-fing.udelar.edu.uy`;
      const summary = escapeIcsText(`${course.name} (${scheduleTitle})`);
      const location = escapeIcsText(
        course.room
          ? `FING UdelaR - ${course.room}`
          : 'Facultad de Ingeniería (FING - UdelaR)'
      );
      const description = escapeIcsText(
        course.code
          ? `Día ${day.perpetualDay} del calendario perpetuo · Código ${course.code}`
          : `Día ${day.perpetualDay} del calendario perpetuo`
      );

      lines.push('BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${nowStamp}`);

      const validStartTime =
        course.startTime && ICS_TIME_RE.test(course.startTime.trim())
          ? course.startTime.trim()
          : null;

      if (validStartTime) {
        const startCompact = formatIcsTime(validStartTime);
        const validEndTime =
          course.endTime &&
          ICS_TIME_RE.test(course.endTime.trim()) &&
          course.endTime.trim() > validStartTime
            ? course.endTime.trim()
            : addOneHourTime(validStartTime);
        const endCompact = formatIcsTime(validEndTime);
        lines.push(
          `DTSTART;TZID=America/Montevideo:${dateCompact}T${startCompact}`,
          `DTEND;TZID=America/Montevideo:${dateCompact}T${endCompact}`
        );
      } else {
        lines.push(
          `DTSTART;VALUE=DATE:${dateCompact}`,
          `DTEND;VALUE=DATE:${nextDateCompact}`
        );
      }

      lines.push(
        `SUMMARY:${summary}`,
        `LOCATION:${location}`,
        `DESCRIPTION:${description}`,
        'END:VEVENT'
      );
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface CustomEvaluation {
  id: string;
  name: string;
  evaluationType: string;
  isoDate: string; // YYYY-MM-DD
  colorIndex: number;
  startTime?: string; // HH:MM
  durationMinutes?: number;
  endTime?: string; // HH:MM (legacy fallback)
  room?: string;
}

export interface CourseDetailsOverride {
  startTime?: string; // HH:MM
  durationMinutes?: number;
  room?: string;
}

export function getCourseOverrideKey(scheduleKey: ScheduleKey, courseId: string): string {
  return `${scheduleKey}:${courseId}`;
}

export function computeEndTimeFromDuration(
  startTime: string | undefined,
  durationMinutes: number | undefined
): string | undefined {
  if (!startTime || !durationMinutes || durationMinutes <= 0) return undefined;
  const match = /^(\d{2}):(\d{2})$/.exec(startTime.trim());
  if (!match) return undefined;
  const totalMinutes = Math.min(
    23 * 60 + 59,
    Number(match[1]) * 60 + Number(match[2]) + Math.round(durationMinutes)
  );
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function computeDurationMinutesFromRange(
  startTime: string | undefined,
  endTime: string | undefined
): number | undefined {
  if (!startTime || !endTime) return undefined;
  const s = /^(\d{2}):(\d{2})$/.exec(startTime.trim());
  const e = /^(\d{2}):(\d{2})$/.exec(endTime.trim());
  if (!s || !e) return undefined;
  const diff = Number(e[1]) * 60 + Number(e[2]) - (Number(s[1]) * 60 + Number(s[2]));
  return diff > 0 ? diff : undefined;
}

export function formatDurationHoursLabel(durationMinutes: number | undefined): string | null {
  if (!durationMinutes || durationMinutes <= 0) return null;
  const hours = durationMinutes / 60;
  const formatted = Number.isInteger(hours)
    ? String(hours)
    : String(Number(hours.toFixed(2))).replace('.', ',');
  return hours === 1 ? `${formatted} h` : `${formatted} hs`;
}

export function applyCourseOverridesToItems(
  items: PerpetualCourseItem[],
  scheduleKey: ScheduleKey,
  overrides: Record<string, CourseDetailsOverride>
): PerpetualCourseItem[] {
  return items.map((item) => {
    const ov = overrides[getCourseOverrideKey(scheduleKey, item.id)];
    if (!ov) return item;
    const startTime = ov.startTime ?? item.startTime;
    const durationMinutes = ov.durationMinutes ?? item.durationMinutes;
    const endTime =
      ov.startTime !== undefined || ov.durationMinutes !== undefined
        ? computeEndTimeFromDuration(startTime, durationMinutes)
        : item.endTime;
    const room = ov.room !== undefined ? ov.room : item.room;
    return {
      ...item,
      startTime,
      endTime,
      durationMinutes,
      room,
    };
  });
}

export interface SyncedCalendarItem extends PerpetualCourseItem {
  scheduleKey: ScheduleKey | 'custom';
  scheduleTitle: string;
  scheduleShortLabel: string;
  isoDate: string;
  isCustom?: boolean;
  evaluationType?: string;
}

export interface SyncedDayBadge {
  scheduleKey: ScheduleKey;
  shortLabel: string;
  perpetualDay: number;
}

export interface SyncedPeriodSummary {
  scheduleKey: ScheduleKey;
  title: string;
  shortLabel: string;
  firstExamIso: string;
  lastExamIso: string;
  holidaysCount: number;
}

export interface MergedCalendarResult {
  dateToItems: Map<string, SyncedCalendarItem[]>;
  dateToDayBadges: Map<string, SyncedDayBadge[]>;
  activePeriods: SyncedPeriodSummary[];
}

export const SCHEDULE_SHORT_LABELS: Record<ScheduleKey, string> = {
  'parciales-s1-p1': '1° Sem · 1° Parcial',
  'parciales-s1-p2': '1° Sem · 2° Parcial',
  'parciales-s2-p1': '2° Sem · 1° Parcial',
  'parciales-s2-p2': '2° Sem · 2° Parcial',
  'examenes-febrero': 'Ex. Febrero',
  'examenes-julio': 'Ex. Julio',
  'examenes-diciembre': 'Ex. Diciembre',
};

function isValidStartYear(iso: string | undefined): iso is string {
  if (!iso) return false;
  const parsed = parseIsoDate(iso);
  return Boolean(parsed && parsed.getFullYear() >= 2000 && parsed.getFullYear() <= 2100);
}

/**
 * Synchronizes all periods that have a valid start date onto a single unified calendar map.
 * Allows viewing e.g. 2nd semester 2nd partials and December exams seamlessly on the same calendar.
 */
export function computeMergedCalendars(
  schedules: Record<ScheduleKey, ScheduleMetadata>,
  startDateBySchedule: Partial<Record<ScheduleKey, string>>,
  activeScheduleKey: ScheduleKey,
  customEvaluations: CustomEvaluation[] = [],
  courseOverrides: Record<string, CourseDetailsOverride> = {}
): MergedCalendarResult {
  const dateToItems = new Map<string, SyncedCalendarItem[]>();
  const dateToDayBadges = new Map<string, SyncedDayBadge[]>();
  const activePeriods: SyncedPeriodSummary[] = [];

  const keys = Object.keys(schedules) as ScheduleKey[];
  // Process active schedule first so its items/badges naturally lead on colliding dates
  const orderedKeys = [
    activeScheduleKey,
    ...keys.filter((k) => k !== activeScheduleKey),
  ];

  for (const key of orderedKeys) {
    const startIso = startDateBySchedule[key];
    if (!isValidStartYear(startIso)) continue;

    const schedule = schedules[key];
    const itemsWithOverrides = applyCourseOverridesToItems(schedule.items, key, courseOverrides);
    const computed = computeScheduleDates(itemsWithOverrides, startIso);
    if (!computed.firstExamIso || !computed.lastExamIso) continue;

    const shortLabel = SCHEDULE_SHORT_LABELS[key];
    activePeriods.push({
      scheduleKey: key,
      title: schedule.title,
      shortLabel,
      firstExamIso: computed.firstExamIso,
      lastExamIso: computed.lastExamIso,
      holidaysCount: computed.holidaysInRange.length,
    });

    for (const day of computed.days) {
      if (!day.isoDate) continue;

      const badges = dateToDayBadges.get(day.isoDate) ?? [];
      badges.push({
        scheduleKey: key,
        shortLabel,
        perpetualDay: day.perpetualDay,
      });
      dateToDayBadges.set(day.isoDate, badges);

      const bucket = dateToItems.get(day.isoDate) ?? [];
      for (const item of day.items) {
        bucket.push({
          ...item,
          scheduleKey: key,
          scheduleTitle: schedule.title,
          scheduleShortLabel: shortLabel,
          isoDate: day.isoDate,
        });
      }
      dateToItems.set(day.isoDate, bucket);
    }
  }

  // Merge user-defined custom evaluations onto their exact calendar dates
  for (const custom of customEvaluations) {
    if (!isValidStartYear(custom.isoDate)) continue;
    const bucket = dateToItems.get(custom.isoDate) ?? [];
    const computedEndTime =
      custom.durationMinutes !== undefined
        ? computeEndTimeFromDuration(custom.startTime, custom.durationMinutes)
        : custom.endTime || undefined;
    bucket.push({
      id: custom.id,
      name: custom.name,
      shortName: custom.name,
      perpetualDay: 0,
      colorIndex: custom.colorIndex,
      startTime: custom.startTime || undefined,
      endTime: computedEndTime,
      durationMinutes: custom.durationMinutes,
      room: custom.room || undefined,
      scheduleKey: 'custom',
      scheduleTitle: custom.evaluationType,
      scheduleShortLabel: custom.evaluationType,
      isoDate: custom.isoDate,
      isCustom: true,
      evaluationType: custom.evaluationType,
    });
    dateToItems.set(custom.isoDate, bucket);
  }

  activePeriods.sort((a, b) => a.firstExamIso.localeCompare(b.firstExamIso));

  return {
    dateToItems,
    dateToDayBadges,
    activePeriods,
  };
}

export type SelectionGroupKey =
  | 'parciales-s1'
  | 'parciales-s2'
  | 'examenes-febrero'
  | 'examenes-julio'
  | 'examenes-diciembre';

/**
 * Maps each schedule to its "Mis materias" selection bucket:
 * - 1er Parcial and 2do Parcial of the same semester share the same selected courses.
 * - Each exam period (Febrero, Julio, Diciembre) keeps its own independent selected courses.
 */
export function getSelectionGroupKey(scheduleKey: ScheduleKey): SelectionGroupKey {
  if (scheduleKey === 'parciales-s1-p1' || scheduleKey === 'parciales-s1-p2') {
    return 'parciales-s1';
  }
  if (scheduleKey === 'parciales-s2-p1' || scheduleKey === 'parciales-s2-p2') {
    return 'parciales-s2';
  }
  return scheduleKey;
}

/**
 * Finds all real calendar dates where 2 or more selected courses collide across all synced periods.
 */
export function findMergedOverlaps(
  dateToItems: Map<string, SyncedCalendarItem[]>,
  isSelected: (item: SyncedCalendarItem) => boolean
): OverlapConflict[] {
  const conflicts: OverlapConflict[] = [];
  const sortedDates = Array.from(dateToItems.keys()).sort();

  for (const isoDate of sortedDates) {
    const dayItems = dateToItems.get(isoDate) ?? [];
    const selectedOnDay = dayItems.filter(isSelected);
    if (selectedOnDay.length >= 2) {
      const primaryPerpetualDay =
        selectedOnDay.find((item) => item.perpetualDay > 0)?.perpetualDay ?? 0;
      conflicts.push({
        perpetualDay: primaryPerpetualDay,
        isoDate,
        courses: selectedOnDay,
      });
    }
  }

  return conflicts;
}

/**
 * Generates a single RFC 5545 .ics calendar file containing all selected courses across synced periods.
 */
export function generateMergedIcsContent(
  calendarName: string,
  dateToItems: Map<string, SyncedCalendarItem[]>,
  isSelected: (item: SyncedCalendarItem) => boolean
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rindo//Calendario Perpetuo FING UdelaR//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    'X-WR-TIMEZONE:America/Montevideo',
    'BEGIN:VTIMEZONE',
    'TZID:America/Montevideo',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:-0300',
    'TZOFFSETTO:-0300',
    'TZNAME:-03',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

  const sortedDates = Array.from(dateToItems.keys()).sort();
  for (const isoDate of sortedDates) {
    const parsedDay = parseIsoDate(isoDate);
    if (!parsedDay) continue;

    const dateCompact = isoDate.replace(/-/g, '');
    const nextDateCompact = toIsoDate(addDays(parsedDay, 1)).replace(/-/g, '');
    const dayItems = dateToItems.get(isoDate) ?? [];

    for (const course of dayItems) {
      if (!isSelected(course)) continue;

      const uid = `rindo-${sanitizeIcsUidPart(String(course.scheduleKey))}-${sanitizeIcsUidPart(course.id)}-${dateCompact}@rindo.fing.udelar.edu.uy`;
      const summary = escapeIcsText(`${course.name} (${course.scheduleTitle})`);
      const location = escapeIcsText(
        course.room
          ? course.isCustom
            ? course.room
            : `FING UdelaR - ${course.room}`
          : 'Facultad de Ingeniería (FING - UdelaR)'
      );
      const description = escapeIcsText(
        course.isCustom
          ? `${course.evaluationType ?? course.scheduleTitle} · Fecha personalizada`
          : course.code
            ? `${course.scheduleTitle} · Día ${course.perpetualDay} del calendario perpetuo · Código ${course.code}`
            : `${course.scheduleTitle} · Día ${course.perpetualDay} del calendario perpetuo`
      );

      lines.push('BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${nowStamp}`);

      const validStartTime =
        course.startTime && ICS_TIME_RE.test(course.startTime.trim())
          ? course.startTime.trim()
          : null;

      if (validStartTime) {
        const startCompact = formatIcsTime(validStartTime);
        const validEndTime =
          course.endTime &&
          ICS_TIME_RE.test(course.endTime.trim()) &&
          course.endTime.trim() > validStartTime
            ? course.endTime.trim()
            : addOneHourTime(validStartTime);
        const endCompact = formatIcsTime(validEndTime);
        lines.push(
          `DTSTART;TZID=America/Montevideo:${dateCompact}T${startCompact}`,
          `DTEND;TZID=America/Montevideo:${dateCompact}T${endCompact}`
        );
      } else {
        lines.push(
          `DTSTART;VALUE=DATE:${dateCompact}`,
          `DTEND;VALUE=DATE:${nextDateCompact}`
        );
      }

      lines.push(
        `SUMMARY:${summary}`,
        `LOCATION:${location}`,
        `DESCRIPTION:${description}`,
        'END:VEVENT'
      );
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
