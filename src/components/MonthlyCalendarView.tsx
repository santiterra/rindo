import { useMemo, type MouseEvent } from 'react';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import { COURSE_PALETTES, type ScheduleKey } from '../data/calendarioPerpetuo';
import {
  buildMonthGrid,
  formatCompactDateEs,
  formatMonthYearEs,
  getUruguayHolidaysForYears,
  type ComputedScheduleResult,
  type MergedCalendarResult,
  type SyncedCalendarItem,
} from '../utils/uruguayCalendar';

interface MonthlyCalendarViewProps {
  year: number;
  monthIndex: number;
  computed: ComputedScheduleResult;
  merged: MergedCalendarResult;
  activeScheduleKey: ScheduleKey;
  isItemSelected: (item: SyncedCalendarItem) => boolean;
  onlyMine: boolean;
  activePopoverDate: string | null;
  highlightedDate?: string | null;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToStartMonth: () => void;
  onSelectSyncedPeriod: (key: ScheduleKey, firstExamIso: string) => void;
  onSelectDay: (isoDate: string, anchorRect: DOMRect) => void;
  onShowAllCourses: () => void;
}

const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

const COMPACT_PERIOD_TAG: Record<ScheduleKey, string> = {
  'parciales-s1-p1': '1°P',
  'parciales-s1-p2': '2°P',
  'parciales-s2-p1': '1°P',
  'parciales-s2-p2': '2°P',
  'examenes-febrero': 'Feb',
  'examenes-julio': 'Jul',
  'examenes-diciembre': 'Dic',
};

export function MonthlyCalendarView({
  year,
  monthIndex,
  computed,
  merged,
  activeScheduleKey,
  isItemSelected,
  onlyMine,
  activePopoverDate,
  highlightedDate = null,
  onPrevMonth,
  onNextMonth,
  onJumpToStartMonth,
  onSelectSyncedPeriod,
  onSelectDay,
  onShowAllCourses,
}: MonthlyCalendarViewProps) {
  const cells = useMemo(() => buildMonthGrid(year, monthIndex), [year, monthIndex]);
  const isMultiPeriod = merged.activePeriods.length > 1;

  // Dynamically compute Uruguay holidays for the viewed year ± 1 so browsing far years stays accurate
  const monthHolidaysMap = useMemo(
    () => getUruguayHolidaysForYears([year - 1, year, year + 1]),
    [year]
  );

  const handleCellClick = (iso: string, e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onSelectDay(iso, rect);
  };

  const totalSelectedInCalendar = useMemo(() => {
    let count = 0;
    merged.dateToItems.forEach((items) => {
      for (const item of items) {
        if (isItemSelected(item)) count += 1;
      }
    });
    return count;
  }, [merged.dateToItems, isItemSelected]);

  return (
    <section className="overflow-hidden rounded-[22px] border border-black/[0.06] bg-white shadow-[0_2px_18px_rgba(0,0,0,0.03)]">
      {/* Calendar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.05] px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="font-[var(--font-display)] text-[19px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
            {formatMonthYearEs(year, monthIndex)}
          </h2>
          {!isMultiPeriod && computed.firstExamIso && computed.lastExamIso && (
            <p className="tabular-nums text-[12.5px] text-[#6E6E73]">
              <span>
                Período {formatCompactDateEs(computed.firstExamIso)} –{' '}
                {formatCompactDateEs(computed.lastExamIso)}
              </span>
              {computed.holidaysInRange.length > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-[#9A5B13]">
                    {computed.holidaysInRange.length}{' '}
                    {computed.holidaysInRange.length === 1
                      ? 'feriado salteado'
                      : 'feriados salteados'}
                  </span>
                </>
              )}
            </p>
          )}
        </div>

        {/* Month Navigation Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Mes anterior"
            className="cursor-pointer flex h-8 w-8 items-center justify-center rounded-[9px] border border-black/[0.07] bg-white text-[#1D1D1F] transition-colors hover:bg-black/[0.04]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onJumpToStartMonth}
            className="cursor-pointer h-8 rounded-[9px] border border-black/[0.07] bg-white px-3 text-[12.5px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.04] whitespace-nowrap"
          >
            Inicio
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Mes siguiente"
            className="cursor-pointer flex h-8 w-8 items-center justify-center rounded-[9px] border border-black/[0.07] bg-white text-[#1D1D1F] transition-colors hover:bg-black/[0.04]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Synced periods strip when 2+ periods have start dates loaded */}
      {isMultiPeriod && (
        <div className="flex flex-wrap items-center gap-2 border-b border-black/[0.05] bg-[#FBFBFD] px-5 py-2.5 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#6E6E73] whitespace-nowrap">
            <Layers className="h-3.5 w-3.5 text-[#0071E3]" />
            Sincronizados:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {merged.activePeriods.map((period) => {
              const isCurrent = period.scheduleKey === activeScheduleKey;
              return (
                <button
                  key={period.scheduleKey}
                  type="button"
                  onClick={() => onSelectSyncedPeriod(period.scheduleKey, period.firstExamIso)}
                  className={`cursor-pointer tabular-nums inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                    isCurrent
                      ? 'bg-[#0071E3]/[0.12] text-[#0071E3] ring-1 ring-inset ring-[#0071E3]/25'
                      : 'bg-black/[0.045] text-[#515154] hover:bg-black/[0.08] hover:text-[#1D1D1F]'
                  }`}
                >
                  <span>{period.shortLabel}</span>
                  <span className="opacity-70">
                    {formatCompactDateEs(period.firstExamIso)} –{' '}
                    {formatCompactDateEs(period.lastExamIso)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Helpful gentle hint when filtering "Solo mis materias" with 0 selected */}
      {onlyMine && totalSelectedInCalendar === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.05] bg-[#FBFBFD] px-5 py-2.5 text-[12.5px] text-[#6E6E73] sm:px-6">
          <span>
            Estás filtrando por <strong>Mis materias</strong>, pero todavía no elegiste ninguna.
          </span>
          <button
            type="button"
            onClick={onShowAllCourses}
            className="cursor-pointer font-medium text-[#0071E3] hover:underline"
          >
            Ver todas las materias
          </button>
        </div>
      )}

      {/* Weekday Column Headers */}
      <div className="grid grid-cols-7 border-b border-black/[0.05] bg-[#FBFBFD]">
        {WEEKDAY_HEADERS.map((label, idx) => (
          <div
            key={label}
            className={`px-1 py-2.5 text-center text-[11.5px] font-medium tracking-[0.01em] sm:px-2 sm:text-[12px] ${
              idx === 6 ? 'text-[#AEAEB2]' : 'text-[#6E6E73]'
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      {/* Monthly Grid */}
      <div className="grid grid-cols-7">
        {cells.map((cell, index) => {
          const allDayItems = merged.dateToItems.get(cell.iso) ?? [];
          const dayBadges = merged.dateToDayBadges.get(cell.iso) ?? [];
          const primaryBadge = dayBadges[0];
          const holidayName = monthHolidaysMap.get(cell.iso);

          const filteredItems = onlyMine
            ? allDayItems.filter(isItemSelected)
            : allDayItems;

          // Prioritize user's selected courses first so they never hide behind "+N más"
          const visibleItems = [...filteredItems].sort(
            (a, b) => Number(isItemSelected(b)) - Number(isItemSelected(a))
          );

          const selectedCount = allDayItems.filter(isItemSelected).length;
          const hasOverlap = selectedCount >= 2;
          const isActive = activePopoverDate === cell.iso;
          const isHighlighted = highlightedDate === cell.iso;

          const isLastCol = (index + 1) % 7 === 0;
          const isLastRow = index >= cells.length - 7;

          const cellBg = hasOverlap
            ? 'bg-amber-50/60 hover:bg-amber-50/90'
            : holidayName
            ? 'bg-[#FCF9F4] hover:bg-[#F9F3E8]'
            : cell.isSunday
            ? 'bg-[#FAFAFC] hover:bg-[#F4F4F7]'
            : !cell.inCurrentMonth
            ? 'bg-[#FCFCFD] hover:bg-[#F6F6F9]'
            : 'bg-white hover:bg-[#F9F9FB]';

          const badgeLabel = primaryBadge
            ? isMultiPeriod
              ? `${COMPACT_PERIOD_TAG[primaryBadge.scheduleKey]}·D${primaryBadge.perpetualDay}`
              : `D${primaryBadge.perpetualDay}`
            : null;

          const badgeTitle =
            dayBadges.length > 0
              ? dayBadges
                  .map((b) => `${b.shortLabel}: Día ${b.perpetualDay}`)
                  .join(' · ')
              : undefined;

          return (
            <button
              key={cell.iso}
              type="button"
              data-iso={cell.iso}
              onClick={(e) => handleCellClick(cell.iso, e)}
              aria-label={`${cell.iso}${primaryBadge ? `, ${primaryBadge.shortLabel} Día ${primaryBadge.perpetualDay}` : ''}${
                holidayName ? `, Feriado ${holidayName}` : ''
              }${visibleItems.length > 0 ? `, ${visibleItems.length} materias` : ''}`}
              className={`cursor-pointer group relative flex min-h-[74px] flex-col items-stretch p-1.5 text-left transition-all duration-150 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] sm:min-h-[116px] sm:p-2 ${cellBg} ${
                !isLastCol ? 'border-r border-black/[0.05]' : ''
              } ${!isLastRow ? 'border-b border-black/[0.05]' : ''} ${
                isActive
                  ? 'z-10 ring-2 ring-inset ring-[#0071E3]'
                  : isHighlighted
                  ? 'z-10 ring-2 ring-inset ring-amber-500'
                  : ''
              }`}
            >
              {/* Subtle highlight pulse ring when jumping from OverlapBanner */}
              {isHighlighted && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 animate-pulse rounded-[2px] ring-2 ring-inset ring-amber-400/80"
                />
              )}

              {/* Top row: date number + perpetual day / overlap indicator */}
              <div className="mb-1 flex items-center justify-between gap-0.5 sm:mb-1.5 sm:gap-1">
                <span
                  className={`tabular-nums inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[12px] font-medium transition-colors sm:text-[12.5px] ${
                    cell.isToday
                      ? 'bg-[#0071E3] font-semibold text-white'
                      : !cell.inCurrentMonth
                      ? 'text-[#C7C7CC]'
                      : cell.isSunday
                      ? 'text-[#AEAEB2]'
                      : primaryBadge
                      ? 'font-semibold text-[#1D1D1F]'
                      : 'text-[#6E6E73]'
                  }`}
                >
                  {cell.dayNumber}
                </span>

                <div className="flex items-center gap-0.5 sm:gap-1">
                  {hasOverlap && (
                    <span
                      title={`${selectedCount} materias tuyas se solapan este día`}
                      className="inline-flex items-center text-amber-600"
                    >
                      <AlertTriangle className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.3} />
                    </span>
                  )}
                  {badgeLabel && (
                    <span
                      title={badgeTitle}
                      className={`tabular-nums hidden text-[10px] font-medium sm:inline ${
                        isMultiPeriod && primaryBadge?.scheduleKey !== activeScheduleKey
                          ? 'text-[#0071E3]'
                          : 'text-[#86868B]'
                      }`}
                    >
                      {badgeLabel}
                      {dayBadges.length > 1 ? `+${dayBadges.length - 1}` : ''}
                    </span>
                  )}
                </div>
              </div>

              {/* Holiday quiet indicator */}
              {holidayName && (
                <>
                  <div className="mb-1 hidden rounded-[7px] bg-amber-500/[0.11] px-1.5 py-1 text-[10.5px] font-medium leading-tight text-[#8A4F08] sm:block">
                    <span className="line-clamp-2">{holidayName}</span>
                  </div>
                  <div className="mt-auto flex items-center justify-center sm:hidden">
                    <span
                      title={holidayName}
                      className="h-1.5 w-4 rounded-full bg-amber-500/70"
                    />
                  </div>
                </>
              )}

              {/* Mobile (< 640px): Native iOS-style compact colored pill dots */}
              {visibleItems.length > 0 && (
                <div className="mt-auto flex flex-col gap-1 sm:hidden">
                  <div className="flex flex-wrap items-center gap-1 px-0.5">
                    {visibleItems.slice(0, 4).map((course: SyncedCalendarItem) => {
                      const palette =
                        COURSE_PALETTES[course.colorIndex % COURSE_PALETTES.length];
                      const isSelected = isItemSelected(course);

                      return (
                        <span
                          key={`${course.scheduleKey}-${course.id}`}
                          style={{
                            backgroundColor: palette.accent,
                            boxShadow: isSelected
                              ? `0 0 0 1.5px #ffffff, 0 0 0 2.5px ${palette.accent}`
                              : undefined,
                          }}
                          className={`rounded-full ${
                            isSelected ? 'h-2 w-2' : 'h-1.5 w-1.5 opacity-80'
                          }`}
                        />
                      );
                    })}
                    {visibleItems.length > 4 && (
                      <span className="tabular-nums text-[9.5px] font-medium leading-none text-[#6E6E73]">
                        +{visibleItems.length - 4}
                      </span>
                    )}
                  </div>
                  {selectedCount > 0 && !hasOverlap && (
                    <span className="inline-flex items-center gap-0.5 px-0.5 text-[9.5px] font-semibold leading-none text-[#0071E3]">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      <span className="tabular-nums">{selectedCount}</span>
                    </span>
                  )}
                </div>
              )}

              {/* Desktop (>= 640px): Soft pastel blocks with vertical left accent bar */}
              {visibleItems.length > 0 && (
                <div className="hidden flex-1 flex-col gap-1 overflow-hidden sm:flex">
                  {visibleItems.slice(0, 3).map((course: SyncedCalendarItem) => {
                    const palette =
                      COURSE_PALETTES[course.colorIndex % COURSE_PALETTES.length];
                    const isSelected = isItemSelected(course);

                    return (
                      <div
                        key={`${course.scheduleKey}-${course.id}`}
                        style={{
                          backgroundColor: palette.bg,
                          boxShadow: isSelected
                            ? `inset 0 0 0 1px ${palette.accent}`
                            : undefined,
                        }}
                        className="relative flex items-center justify-between gap-1 overflow-hidden rounded-[6px] py-[3px] pl-2 pr-1.5"
                      >
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: palette.accent }}
                          className="absolute bottom-[3px] left-[3px] top-[3px] w-[2.5px] rounded-full"
                        />
                        <span
                          style={{ color: palette.text }}
                          className={`truncate text-[11px] leading-tight ${
                            isSelected ? 'font-semibold' : 'font-medium'
                          }`}
                        >
                          {course.shortName}
                        </span>
                        {isSelected && (
                          <Check
                            className="h-2.5 w-2.5 shrink-0"
                            style={{ color: palette.accent }}
                            strokeWidth={3}
                          />
                        )}
                      </div>
                    );
                  })}

                  {visibleItems.length > 3 && (
                    <span className="px-1 text-[10.5px] font-medium text-[#6E6E73]">
                      +{visibleItems.length - 3} más
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Quiet bottom legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.05] bg-[#FBFBFD] px-5 py-2.5 text-[12px] text-[#6E6E73] sm:px-6">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>Hacé clic en cualquier día para ver el detalle y elegir materias</span>
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <span className="text-[#86868B]">
            Domingos y feriados de Uruguay se saltean automáticamente
          </span>
        </span>
      </div>
    </section>
  );
}
