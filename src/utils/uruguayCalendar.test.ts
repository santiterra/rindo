import { describe, expect, it } from 'vitest';
import { SCHEDULES, type PerpetualCourseItem } from '../data/calendarioPerpetuo';
import {
  addDays,
  applyLey16805Shift,
  buildMonthGrid,
  computeMergedCalendars,
  computeScheduleDates,
  escapeIcsText,
  findMergedOverlaps,
  findSelectedOverlaps,
  formatCompactDateEs,
  formatLongDateEs,
  formatMonthYearEs,
  formatShortDateEs,
  generateIcsContent,
  generateMergedIcsContent,
  getEasterSunday,
  getSelectionGroupKey,
  getUruguayHolidaysForYears,
  getUruguayHolidaysMap,
  parseIsoDate,
  toIsoDate,
} from './uruguayCalendar';

function makeCourse(
  overrides: Partial<PerpetualCourseItem> &
    Pick<PerpetualCourseItem, 'id' | 'name' | 'perpetualDay'>
): PerpetualCourseItem {
  return {
    shortName: overrides.name,
    colorIndex: 0,
    ...overrides,
  };
}

describe('applyLey16805Shift', () => {
  it('keeps 2026 movable holidays on their exact dates (Sun / Mon)', () => {
    // 2026-04-19 is Sunday -> stays Apr 19
    expect(toIsoDate(applyLey16805Shift(2026, 4, 19))).toBe('2026-04-19');
    // 2026-05-18 is Monday -> stays May 18
    expect(toIsoDate(applyLey16805Shift(2026, 5, 18))).toBe('2026-05-18');
    // 2026-10-12 is Monday -> stays Oct 12
    expect(toIsoDate(applyLey16805Shift(2026, 10, 12))).toBe('2026-10-12');
  });

  it('shifts 2027 Tuesday holidays to previous Monday and keeps Monday unchanged', () => {
    // 2027-04-19 is Monday -> stays Apr 19
    expect(toIsoDate(applyLey16805Shift(2027, 4, 19))).toBe('2027-04-19');
    // 2027-05-18 is Tuesday -> moves to Monday May 17
    expect(toIsoDate(applyLey16805Shift(2027, 5, 18))).toBe('2027-05-17');
    // 2027-10-12 is Tuesday -> moves to Monday Oct 11
    expect(toIsoDate(applyLey16805Shift(2027, 10, 12))).toBe('2027-10-11');
  });

  it('shifts 2028 Wednesday to previous Monday and Thursday to next Monday', () => {
    // 2028-04-19 is Wednesday -> moves to Monday Apr 17
    expect(toIsoDate(applyLey16805Shift(2028, 4, 19))).toBe('2028-04-17');
    // 2028-05-18 is Thursday -> moves to Monday May 22
    expect(toIsoDate(applyLey16805Shift(2028, 5, 18))).toBe('2028-05-22');
    // 2028-10-12 is Thursday -> moves to Monday Oct 16
    expect(toIsoDate(applyLey16805Shift(2028, 10, 12))).toBe('2028-10-16');
  });

  it('shifts Friday to next Monday and keeps Saturday unchanged', () => {
    // 2029-05-18 is Friday -> moves to Monday May 21 (+3)
    expect(toIsoDate(applyLey16805Shift(2029, 5, 18))).toBe('2029-05-21');
    // 2024-05-18 is Saturday -> stays May 18
    expect(toIsoDate(applyLey16805Shift(2024, 5, 18))).toBe('2024-05-18');
  });
});

describe('getUruguayHolidaysMap & getUruguayHolidaysForYears', () => {
  it('computes fixed holidays, Carnaval, and Semana de Turismo accurately for 2026', () => {
    expect(toIsoDate(getEasterSunday(2026))).toBe('2026-04-05');

    const map2026 = getUruguayHolidaysMap(2026);

    // Fixed non-movable holidays
    expect(map2026.get('2026-01-01')).toBe('Año Nuevo');
    expect(map2026.get('2026-01-06')).toBe('Día de los Reyes');
    expect(map2026.get('2026-05-01')).toBe('Día de los Trabajadores');
    expect(map2026.get('2026-06-19')).toBe('Natalicio de Artigas');
    expect(map2026.get('2026-07-18')).toBe('Jura de la Constitución');
    expect(map2026.get('2026-08-25')).toBe('Declaratoria de la Independencia');
    expect(map2026.get('2026-11-02')).toBe('Día de los Difuntos');
    expect(map2026.get('2026-12-25')).toBe('Navidad');

    // Ley 16.805 holidays in 2026
    expect(map2026.get('2026-04-19')).toBe('Desembarco de los 33 Orientales');
    expect(map2026.get('2026-05-18')).toBe('Batalla de Las Piedras');
    expect(map2026.get('2026-10-12')).toBe('Día de la Diversidad Cultural');

    // Carnaval 2026 (Easter Apr 5 -> -48 = Feb 16, -47 = Feb 17)
    expect(map2026.get('2026-02-16')).toBe('Lunes de Carnaval');
    expect(map2026.get('2026-02-17')).toBe('Martes de Carnaval');

    // Semana de Turismo 2026 (Mar 30 -> Apr 4)
    expect(map2026.get('2026-03-30')).toBe('Semana de Turismo (Lunes)');
    expect(map2026.get('2026-03-31')).toBe('Semana de Turismo (Martes)');
    expect(map2026.get('2026-04-01')).toBe('Semana de Turismo (Miércoles)');
    expect(map2026.get('2026-04-02')).toBe('Jueves de Turismo');
    expect(map2026.get('2026-04-03')).toBe('Viernes de Turismo');
    expect(map2026.get('2026-04-04')).toBe('Sábado de Turismo');
    expect(map2026.has('2026-04-05')).toBe(false);
  });

  it('registers Ley 16.805 shifted dates and removes unshifted dates in 2027 and 2028', () => {
    const map2027 = getUruguayHolidaysMap(2027);
    expect(map2027.get('2027-04-19')).toBe('Desembarco de los 33 Orientales');
    expect(map2027.get('2027-05-17')).toBe('Batalla de Las Piedras');
    expect(map2027.has('2027-05-18')).toBe(false);
    expect(map2027.get('2027-10-11')).toBe('Día de la Diversidad Cultural');
    expect(map2027.has('2027-10-12')).toBe(false);

    const map2028 = getUruguayHolidaysMap(2028);
    expect(map2028.get('2028-04-17')).toBe('Desembarco de los 33 Orientales');
    expect(map2028.has('2028-04-19')).toBe(false);
    expect(map2028.get('2028-05-22')).toBe('Batalla de Las Piedras');
    expect(map2028.has('2028-05-18')).toBe(false);
    expect(map2028.get('2028-10-16')).toBe('Día de la Diversidad Cultural');
    expect(map2028.has('2028-10-12')).toBe(false);
  });

  it('combines labels cleanly when a holiday collides with Semana de Turismo (2025-04-19)', () => {
    // In 2025, Easter is April 20 -> April 19 is both Sábado de Turismo and Desembarco de los 33 Orientales
    expect(toIsoDate(getEasterSunday(2025))).toBe('2025-04-20');
    const map2025 = getUruguayHolidaysMap(2025);
    expect(map2025.get('2025-04-19')).toBe('Desembarco de los 33 Orientales / Sábado de Turismo');
  });

  it('merges holidays across arbitrary years without duplicating repeated years', () => {
    const multi = getUruguayHolidaysForYears([2026, 2027, 2028, 2026]);
    expect(multi.get('2026-05-18')).toBe('Batalla de Las Piedras');
    expect(multi.get('2027-05-17')).toBe('Batalla de Las Piedras');
    expect(multi.get('2028-05-22')).toBe('Batalla de Las Piedras');
  });
});

describe('computeScheduleDates', () => {
  it('skips starting on a Sunday and assigns Día 1 to Monday', () => {
    const items: PerpetualCourseItem[] = [
      makeCourse({ id: 'c1', name: 'Cálculo DIV', perpetualDay: 1 }),
      makeCourse({ id: 'c2', name: 'GAL 1', perpetualDay: 2 }),
    ];

    // 2026-05-03 is Sunday
    const result = computeScheduleDates(items, '2026-05-03');
    expect(result.firstExamIso).toBe('2026-05-04');
    expect(result.lastExamIso).toBe('2026-05-05');
    expect(result.perpetualDayToDate.get(1)).toBe('2026-05-04');
    expect(result.perpetualDayToDate.get(2)).toBe('2026-05-05');
    expect(result.dateToPerpetualDay.has('2026-05-03')).toBe(false);
  });

  it('skips starting on a holiday (May 1) and also skips following Sunday', () => {
    const items: PerpetualCourseItem[] = [
      makeCourse({ id: 'c1', name: 'Cálculo DIV', perpetualDay: 1 }),
      makeCourse({ id: 'c2', name: 'GAL 1', perpetualDay: 2 }),
    ];

    // 2026-05-01 is Friday (Día de los Trabajadores), 2026-05-02 is Sat, 2026-05-03 is Sun
    const result = computeScheduleDates(items, '2026-05-01');
    expect(result.perpetualDayToDate.get(1)).toBe('2026-05-02');
    expect(result.perpetualDayToDate.get(2)).toBe('2026-05-04');
    expect(result.holidaysInRange).toEqual([
      { iso: '2026-05-01', name: 'Día de los Trabajadores' },
    ]);
  });

  it('skips May 1 and Sunday when crossing May 1', () => {
    const items: PerpetualCourseItem[] = [
      makeCourse({ id: 'c1', name: 'A', perpetualDay: 1 }),
      makeCourse({ id: 'c2', name: 'B', perpetualDay: 2 }),
      makeCourse({ id: 'c3', name: 'C', perpetualDay: 3 }),
    ];

    // 2026-04-30 Thu -> Día 1
    // 2026-05-01 Fri -> Holiday (skipped)
    // 2026-05-02 Sat -> Día 2
    // 2026-05-03 Sun -> Sunday (skipped)
    // 2026-05-04 Mon -> Día 3
    const result = computeScheduleDates(items, '2026-04-30');
    expect(result.days.map((d) => d.isoDate)).toEqual([
      '2026-04-30',
      '2026-05-02',
      '2026-05-04',
    ]);
    expect(result.holidaysInRange).toEqual([
      { iso: '2026-05-01', name: 'Día de los Trabajadores' },
    ]);
  });

  it('skips Sunday and both Carnaval days when crossing Carnaval 2026', () => {
    const items: PerpetualCourseItem[] = [
      makeCourse({ id: 'c1', name: 'Prog 1', perpetualDay: 1 }),
      makeCourse({ id: 'c2', name: 'Discreta 1', perpetualDay: 2 }),
    ];

    // 2026-02-14 Sat -> Día 1
    // 2026-02-15 Sun -> skipped
    // 2026-02-16 Mon -> Lunes de Carnaval (skipped)
    // 2026-02-17 Tue -> Martes de Carnaval (skipped)
    // 2026-02-18 Wed -> Día 2
    const result = computeScheduleDates(items, '2026-02-14');
    expect(result.perpetualDayToDate.get(1)).toBe('2026-02-14');
    expect(result.perpetualDayToDate.get(2)).toBe('2026-02-18');
    expect(result.holidaysInRange).toEqual([
      { iso: '2026-02-16', name: 'Lunes de Carnaval' },
      { iso: '2026-02-17', name: 'Martes de Carnaval' },
    ]);
  });

  it('sorts items within each day by startTime first, then alphabetically in Spanish', () => {
    const items: PerpetualCourseItem[] = [
      makeCourse({ id: 'u2', name: 'Programación 1', perpetualDay: 1 }),
      makeCourse({ id: 't2', name: 'Física 1', perpetualDay: 1, startTime: '14:00', endTime: '17:00' }),
      makeCourse({ id: 'u1', name: 'Álgebra Lineal', perpetualDay: 1 }),
      makeCourse({ id: 't1b', name: 'Cálculo DIVV', perpetualDay: 1, startTime: '08:30', endTime: '11:30' }),
      makeCourse({ id: 't1a', name: 'Cálculo DIV', perpetualDay: 1, startTime: '08:30', endTime: '11:30' }),
    ];

    const result = computeScheduleDates(items, '2026-05-04');
    expect(result.days[0].items.map((c) => c.id)).toEqual([
      't1a', // 08:30 Cálculo DIV
      't1b', // 08:30 Cálculo DIVV
      't2',  // 14:00 Física 1
      'u1',  // untimed Álgebra Lineal
      'u2',  // untimed Programación 1
    ]);
  });

  it('handles null startDateIso gracefully without resolving dates', () => {
    const items: PerpetualCourseItem[] = [
      makeCourse({ id: 'c2', name: 'Programación 1', perpetualDay: 1 }),
      makeCourse({ id: 'c1', name: 'Cálculo DIV', perpetualDay: 1 }),
    ];

    const result = computeScheduleDates(items, null);
    expect(result.firstExamIso).toBeNull();
    expect(result.lastExamIso).toBeNull();
    expect(result.days[0].isoDate).toBeNull();
    expect(result.days[0].items.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(result.holidaysInRange).toEqual([]);
  });

  it('handles year boundary rollover across New Year', () => {
    const items: PerpetualCourseItem[] = [
      makeCourse({ id: 'c1', name: 'A', perpetualDay: 1 }),
      makeCourse({ id: 'c2', name: 'B', perpetualDay: 2 }),
      makeCourse({ id: 'c3', name: 'C', perpetualDay: 3 }),
    ];

    // 2026-12-31 Thu -> Día 1
    // 2027-01-01 Fri -> Año Nuevo (skipped)
    // 2027-01-02 Sat -> Día 2
    // 2027-01-03 Sun -> Sunday (skipped)
    // 2027-01-04 Mon -> Día 3
    const result = computeScheduleDates(items, '2026-12-31');
    expect(result.days.map((d) => d.isoDate)).toEqual([
      '2026-12-31',
      '2027-01-02',
      '2027-01-04',
    ]);
    expect(result.holidaysInRange).toEqual([
      { iso: '2027-01-01', name: 'Año Nuevo' },
    ]);
  });
});

describe('findSelectedOverlaps', () => {
  it('detects days with 2 or more selected courses and ignores days with 0 or 1', () => {
    const items: PerpetualCourseItem[] = [
      makeCourse({ id: 'c1', name: 'Cálculo DIV', perpetualDay: 1 }),
      makeCourse({ id: 'c2', name: 'GAL 1', perpetualDay: 1 }),
      makeCourse({ id: 'c3', name: 'Física 1', perpetualDay: 1 }),
      makeCourse({ id: 'c4', name: 'Prog 1', perpetualDay: 2 }),
      makeCourse({ id: 'c5', name: 'Discreta 1', perpetualDay: 2 }),
      makeCourse({ id: 'c6', name: 'Lógica', perpetualDay: 3 }),
    ];

    const schedule = computeScheduleDates(items, '2026-05-04');
    const selected = new Set(['c1', 'c3', 'c4']);

    const overlaps = findSelectedOverlaps(schedule.days, selected);
    expect(overlaps).toHaveLength(1);
    expect(overlaps[0].perpetualDay).toBe(1);
    expect(overlaps[0].isoDate).toBe('2026-05-04');
    expect(overlaps[0].courses.map((c) => c.id)).toEqual(['c1', 'c3']);
  });
});

describe('generateIcsContent & escapeIcsText', () => {
  it('escapes RFC 5545 special characters cleanly', () => {
    expect(escapeIcsText('A, B; C\\D\nLine2\r\nLine3')).toBe(
      'A\\, B\\; C\\\\D\\nLine2\\nLine3'
    );
  });

  it('generates timed events, all-day perpetual events, VTIMEZONE, and proper escaping', () => {
    const items: PerpetualCourseItem[] = [
      makeCourse({
        id: 'timed-1',
        name: 'Cálculo, Álgebra; & Más',
        code: '1061',
        perpetualDay: 1,
        startTime: '08:30',
        endTime: '11:30',
        room: 'Aulario, Salón 101; Piso 1',
      }),
      makeCourse({
        id: 'allday-1',
        name: 'Programación 1',
        perpetualDay: 2,
      }),
      makeCourse({
        id: 'unselected',
        name: 'No Incluir',
        perpetualDay: 2,
      }),
    ];

    // 2026-12-30 Wed -> Día 1 (timed)
    // 2026-12-31 Thu -> Día 2 (all-day, verifying DTEND rolls over to 20270101)
    const schedule = computeScheduleDates(items, '2026-12-30');
    const ics = generateIcsContent(
      'Exámenes; Diciembre, 2026',
      schedule.days,
      new Set(['timed-1', 'allday-1'])
    );

    // CRLF line endings & production headers
    expect(ics).toContain('\r\n');
    expect(ics).toContain('PRODID:-//Rindo//Calendario Perpetuo FING UdelaR//ES');
    expect(ics).toContain('X-WR-CALNAME:Rindo - Exámenes\\; Diciembre\\, 2026');

    // Proper VTIMEZONE for America/Montevideo
    expect(ics).toContain('BEGIN:VTIMEZONE');
    expect(ics).toContain('TZID:America/Montevideo');
    expect(ics).toContain('TZOFFSETFROM:-0300');
    expect(ics).toContain('TZOFFSETTO:-0300');
    expect(ics).toContain('TZNAME:-03');
    expect(ics).toContain('END:VTIMEZONE');

    // Timed event
    expect(ics).toContain('DTSTART;TZID=America/Montevideo:20261230T083000');
    expect(ics).toContain('DTEND;TZID=America/Montevideo:20261230T113000');
    expect(ics).toContain(
      'SUMMARY:Cálculo\\, Álgebra\\; & Más (Exámenes\\; Diciembre\\, 2026)'
    );
    expect(ics).toContain('LOCATION:FING UdelaR - Aulario\\, Salón 101\\; Piso 1');
    expect(ics).toContain('DESCRIPTION:Día 1 del calendario perpetuo · Código 1061');

    // All-day perpetual event with next-day DTEND across year rollover & default location
    expect(ics).toContain('DTSTART;VALUE=DATE:20261231');
    expect(ics).toContain('DTEND;VALUE=DATE:20270101');
    expect(ics).toContain('LOCATION:Facultad de Ingeniería (FING - UdelaR)');
    expect(ics).toContain('DESCRIPTION:Día 2 del calendario perpetuo\r\n');
    expect(ics).not.toContain('Código undefined');

    // Unselected course omitted
    expect(ics).not.toContain('No Incluir');
  });
});

describe('date & formatting helpers', () => {
  it('parses valid ISO dates and rejects malformed or out-of-range dates', () => {
    const valid = parseIsoDate('2026-05-18');
    expect(valid).not.toBeNull();
    expect(toIsoDate(valid!)).toBe('2026-05-18');
    expect(toIsoDate(addDays(valid!, 3))).toBe('2026-05-21');

    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(parseIsoDate('invalid')).toBeNull();
  });

  it('builds a Monday-to-Sunday month grid with accurate flags', () => {
    // May 2026 starts on Friday (index 4 in Mon..Sun) and has 31 days -> 35 cells (5 rows)
    const grid = buildMonthGrid(2026, 4);
    expect(grid.length % 7).toBe(0);
    expect(grid.length).toBe(35);
    expect(grid[0].iso).toBe('2026-04-27'); // Monday
    expect(grid[0].inCurrentMonth).toBe(false);
    expect(grid[4].iso).toBe('2026-05-01');
    expect(grid[4].inCurrentMonth).toBe(true);
    expect(grid[6].iso).toBe('2026-05-03');
    expect(grid[6].isSunday).toBe(true);
    expect(grid[grid.length - 1].iso).toBe('2026-05-31');
    expect(grid[grid.length - 1].isSunday).toBe(true);
  });

  it('formats Spanish dates properly', () => {
    expect(formatMonthYearEs(2026, 4)).toBe('Mayo 2026');
    expect(formatLongDateEs('2026-05-18')).toBe('Lunes 18 de mayo');
    expect(formatShortDateEs('2026-05-18')).toBe('Lun 18 may');
    expect(formatCompactDateEs('2026-05-18')).toBe('18 may');
  });
});

describe('multi-period calendar synchronization & selection groups', () => {
  it('shares selection group between 1st and 2nd partial of the same semester, and isolates exam periods', () => {
    expect(getSelectionGroupKey('parciales-s1-p1')).toBe('parciales-s1');
    expect(getSelectionGroupKey('parciales-s1-p2')).toBe('parciales-s1');
    expect(getSelectionGroupKey('parciales-s2-p1')).toBe('parciales-s2');
    expect(getSelectionGroupKey('parciales-s2-p2')).toBe('parciales-s2');
    expect(getSelectionGroupKey('examenes-febrero')).toBe('examenes-febrero');
    expect(getSelectionGroupKey('examenes-julio')).toBe('examenes-julio');
    expect(getSelectionGroupKey('examenes-diciembre')).toBe('examenes-diciembre');
  });

  it('merges multiple loaded periods onto one calendar and respects per-group selection', () => {
    const merged = computeMergedCalendars(
      SCHEDULES,
      {
        'parciales-s2-p2': '2026-10-29',
        'examenes-diciembre': '2026-12-04',
      },
      'parciales-s2-p2'
    );

    expect(merged.activePeriods.map((p) => p.scheduleKey)).toEqual([
      'parciales-s2-p2',
      'examenes-diciembre',
    ]);

    // 2do Semestre 2do Parcial Día 1 = Thu 2026-10-29
    expect(merged.dateToDayBadges.get('2026-10-29')?.[0].scheduleKey).toBe('parciales-s2-p2');
    // Exámenes Diciembre Día 8 (Redes de Computadoras) = Sat 2026-12-12 (starting Fri 04/12, skipping Sun 06/12)
    const dec12Items = merged.dateToItems.get('2026-12-12') ?? [];
    expect(dec12Items.some((c) => c.id === 'redes' && c.scheduleKey === 'examenes-diciembre')).toBe(
      true
    );

    // Independent selection: select 'redes' only in December exams, 'gal2' only in S2 partials
    const isSelected = (item: { scheduleKey: string; id: string }) =>
      (item.scheduleKey === 'parciales-s2-p2' && item.id === 'gal2') ||
      (item.scheduleKey === 'examenes-diciembre' && item.id === 'redes');

    const overlaps = findMergedOverlaps(merged.dateToItems, isSelected);
    expect(overlaps).toEqual([]);

    const ics = generateMergedIcsContent('Rindo - Sincronizado', merged.dateToItems, isSelected);
    expect(ics).toContain('Redes de Computadoras (Exámenes · Diciembre)');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261212');
    expect(ics).toContain('Geometría y Álgebra Lineal 2 (2do Semestre · 2do Parcial)');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261029');
  });

  it('merges custom evaluations onto the calendar, detects overlaps, and exports them to .ics', () => {
    const merged = computeMergedCalendars(
      SCHEDULES,
      { 'parciales-s2-p2': '2026-10-29' },
      'parciales-s2-p2',
      [
        {
          id: 'custom-1',
          name: 'Taller de Programación',
          evaluationType: 'Defensa',
          isoDate: '2026-10-29',
          colorIndex: 2,
          startTime: '14:30',
          durationMinutes: 90,
          room: 'Aulario Salón B01',
        },
        {
          id: 'custom-2',
          name: 'Proyecto de Grado',
          evaluationType: 'Prueba final',
          isoDate: '2026-11-15',
          colorIndex: 3,
          startTime: '09:00',
        },
        {
          id: 'custom-3',
          name: 'Seminario',
          evaluationType: 'Entrega',
          isoDate: '2026-11-20',
          colorIndex: 4,
        },
      ],
      {
        'parciales-s2-p2:gal2': {
          startTime: '08:30',
          durationMinutes: 150,
          room: 'Aulario Salón B01',
        },
      }
    );

    const oct29Items = merged.dateToItems.get('2026-10-29') ?? [];
    expect(oct29Items.some((item) => item.isCustom && item.name === 'Taller de Programación')).toBe(
      true
    );

    const nov15Items = merged.dateToItems.get('2026-11-15') ?? [];
    expect(nov15Items).toHaveLength(1);
    expect(nov15Items[0].evaluationType).toBe('Prueba final');

    const isSelected = (item: { isCustom?: boolean; scheduleKey: string; id: string }) =>
      Boolean(item.isCustom) || (item.scheduleKey === 'parciales-s2-p2' && item.id === 'gal2');

    // Overlap between GAL 2 (Día 1 -> 2026-10-29) and custom Defensa on 2026-10-29
    const overlaps = findMergedOverlaps(merged.dateToItems, isSelected);
    expect(overlaps).toHaveLength(1);
    expect(overlaps[0].isoDate).toBe('2026-10-29');
    expect(overlaps[0].perpetualDay).toBe(1);
    expect(overlaps[0].courses.map((c) => c.id)).toContain('custom-1');
    expect(overlaps[0].courses.map((c) => c.id)).toContain('gal2');

    const ics = generateMergedIcsContent('Rindo - Test', merged.dateToItems, isSelected);
    expect(ics).toContain('SUMMARY:Taller de Programación (Defensa)');
    expect(ics).toContain('DESCRIPTION:Defensa · Fecha personalizada');
    expect(ics).toContain('DTSTART;TZID=America/Montevideo:20261029T143000');
    expect(ics).toContain('DTEND;TZID=America/Montevideo:20261029T160000');
    expect(ics).toContain('LOCATION:Aulario Salón B01');
    // Official course with override (08:30 + 150 min = 11:00)
    expect(ics).toContain('DTSTART;TZID=America/Montevideo:20261029T083000');
    expect(ics).toContain('DTEND;TZID=America/Montevideo:20261029T110000');
    expect(ics).toContain('LOCATION:FING UdelaR - Aulario Salón B01');
    // Custom with startTime only defaults DTEND to +1 hour
    expect(ics).toContain('SUMMARY:Proyecto de Grado (Prueba final)');
    expect(ics).toContain('DTSTART;TZID=America/Montevideo:20261115T090000');
    expect(ics).toContain('DTEND;TZID=America/Montevideo:20261115T100000');
    // Custom without startTime remains an all-day event
    expect(ics).toContain('SUMMARY:Seminario (Entrega)');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261120');
  });
});
