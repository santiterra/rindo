import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, Clock, MapPin, Plus, Search, Trash2, X } from 'lucide-react';
import { motion } from 'motion/react';
import {
  COURSE_PALETTES,
  matchesCourseQuery,
  type ScheduleKey,
} from '../data/calendarioPerpetuo';
import {
  formatLongDateEs,
  parseIsoDate,
  type SyncedCalendarItem,
  type SyncedDayBadge,
} from '../utils/uruguayCalendar';

interface DayPopoverProps {
  isoDate: string;
  anchorRect: DOMRect;
  dayBadges: SyncedDayBadge[];
  isMultiPeriod: boolean;
  holidayName: string | undefined;
  items: SyncedCalendarItem[];
  isItemSelected: (item: SyncedCalendarItem) => boolean;
  onToggleCourse: (courseId: string, scheduleKey: ScheduleKey) => void;
  onRemoveCustomEvaluation: (id: string) => void;
  onClose: () => void;
}

export function DayPopover({
  isoDate,
  anchorRect,
  dayBadges,
  isMultiPeriod,
  holidayName,
  items,
  isItemSelected,
  onToggleCourse,
  onRemoveCustomEvaluation,
  onClose,
}: DayPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [filterQuery, setFilterQuery] = useState('');
  const [coords, setCoords] = useState<{ top: number; left: number; isMobile: boolean }>({
    top: 0,
    left: 0,
    isMobile: false,
  });

  // Reset inline filter whenever switching to a different day
  useEffect(() => {
    setFilterQuery('');
  }, [isoDate]);

  // Focus the close button on mount for keyboard accessibility
  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    const computePosition = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < 640) {
        setCoords({ top: 0, left: 0, isMobile: true });
        return;
      }

      const popWidth = 360;
      const popHeight = popoverRef.current?.offsetHeight ?? 360;
      const margin = 14;

      // Prefer opening to the right of the cell; fallback to left if clipping
      let left = anchorRect.right + 10;
      if (left + popWidth > vw - margin) {
        left = anchorRect.left - popWidth - 10;
      }
      if (left < margin) {
        left = Math.max(margin, Math.min(vw - popWidth - margin, anchorRect.left));
      }

      let top = anchorRect.top - 8;
      if (top + popHeight > vh - margin) {
        top = Math.max(margin, vh - popHeight - margin);
      }
      if (top < 76) {
        top = 76;
      }

      setCoords({ top, left, isMobile: false });
    };

    const handleWindowScroll = (e: Event) => {
      // Never close on mobile scroll, and never close when scrolling inside the popover
      if (window.innerWidth < 640) return;
      if (e.target instanceof Node && popoverRef.current?.contains(e.target)) {
        return;
      }
      onClose();
    };

    computePosition();
    window.addEventListener('resize', computePosition);
    if (window.innerWidth >= 640) {
      window.addEventListener('scroll', handleWindowScroll, { passive: true });
    }
    return () => {
      window.removeEventListener('resize', computePosition);
      window.removeEventListener('scroll', handleWindowScroll);
    };
  }, [anchorRect, items.length, onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const parsed = parseIsoDate(isoDate);
  const isSunday = parsed?.getDay() === 0;
  const selectedOnDay = items.filter(isItemSelected);
  const hasOverlap = selectedOnDay.length >= 2;
  const showInlineFilter = items.length >= 6;
  const hasOfficialItems = items.some((item) => !item.isCustom);
  const hasAnyTimeOrRoom = items.some(
    (item) => Boolean(item.startTime || item.endTime || item.room)
  );

  // Sort selected courses to the top and apply optional inline filter
  const displayedItems = useMemo(() => {
    const sorted = [...items].sort(
      (a, b) => Number(isItemSelected(b)) - Number(isItemSelected(a))
    );
    const trimmed = filterQuery.trim();
    if (!trimmed) return sorted;
    return sorted.filter(
      (course) =>
        matchesCourseQuery(course, trimmed) ||
        (course.evaluationType?.toLowerCase().includes(trimmed.toLowerCase()) ?? false)
    );
  }, [items, isItemSelected, filterQuery]);

  const daySummaryText = useMemo(() => {
    if (dayBadges.length === 0) {
      if (items.length > 0) {
        return `${items.length} ${
          items.length === 1 ? 'fecha personalizada' : 'fechas personalizadas'
        }`;
      }
      return null;
    }
    if (dayBadges.length === 1 && !isMultiPeriod) {
      return `Día ${dayBadges[0].perpetualDay} del calendario perpetuo · ${items.length} ${
        items.length === 1 ? 'evaluación' : 'evaluaciones'
      }`;
    }
    return dayBadges.map((b) => `${b.shortLabel} (Día ${b.perpetualDay})`).join(' · ');
  }, [dayBadges, isMultiPeriod, items.length]);

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle del ${formatLongDateEs(isoDate)}`}
    >
      {/* Invisible backdrop on desktop, soft translucent dim on mobile */}
      <div
        onClick={onClose}
        className={`fixed inset-0 transition-opacity ${
          coords.isMobile ? 'bg-black/30 backdrop-blur-[2px] dark:bg-black/55' : 'bg-transparent'
        }`}
      />

      <motion.div
        ref={popoverRef}
        initial={{ opacity: 0, scale: 0.96, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 4 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        style={
          coords.isMobile
            ? undefined
            : {
                position: 'fixed',
                top: `${coords.top}px`,
                left: `${coords.left}px`,
                width: '360px',
              }
        }
        className={
          coords.isMobile
            ? 'fixed inset-x-4 bottom-4 z-10 flex max-h-[82vh] flex-col rounded-[22px] border border-black/[0.08] bg-white/95 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.18)] backdrop-blur-xl dark:border-white/[0.12] dark:bg-[#1C1C1E]/95 dark:shadow-[0_20px_60px_rgba(0,0,0,0.6)]'
            : 'z-10 flex max-h-[78vh] flex-col rounded-[20px] border border-black/[0.08] bg-white/95 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.14),0_2px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl dark:border-white/[0.12] dark:bg-[#1C1C1E]/95 dark:shadow-[0_18px_48px_rgba(0,0,0,0.6)]'
        }
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3">
          <div>
            <h3 className="font-[var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7]">
              {formatLongDateEs(isoDate)}
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6E6E73] dark:text-[#A1A1A6]">
              {holidayName ? (
                <span className="font-medium text-[#9A5B13] dark:text-amber-400">
                  Feriado en Uruguay · {holidayName}
                </span>
              ) : isSunday && items.length === 0 ? (
                <span>Domingo · Sin evaluaciones</span>
              ) : daySummaryText ? (
                <span className="tabular-nums">{daySummaryText}</span>
              ) : (
                <span>Sin evaluaciones programadas</span>
              )}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle del día"
            className="cursor-pointer flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-[#6E6E73] transition-colors hover:bg-black/[0.1] hover:text-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] dark:bg-white/[0.08] dark:text-[#A1A1A6] dark:hover:bg-white/[0.15] dark:hover:text-[#F5F5F7]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Overlap warning inside popover */}
        {hasOverlap && (
          <div className="mt-3 flex shrink-0 items-start gap-2 rounded-[12px] border border-amber-300/70 bg-amber-50/90 px-3 py-2 text-[12px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/[0.14] dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Tenés <strong>{selectedOnDay.length} evaluaciones seleccionadas</strong> en esta misma
              jornada.
            </span>
          </div>
        )}

        {/* Compact inline filter on busy days (6+ courses) */}
        {showInlineFilter && (
          <div className="relative mt-3 shrink-0">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#86868B] dark:text-[#8E8E93]" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Filtrar materias de este día..."
              aria-label="Filtrar materias de este día"
              className="h-8 w-full rounded-[9px] border border-black/[0.08] bg-[#F5F5F7]/80 pl-8 pr-7 text-[12.5px] text-[#1D1D1F] placeholder:text-[#86868B] transition-all duration-150 focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15 dark:border-white/[0.1] dark:bg-[#2C2C2E]/80 dark:text-[#F5F5F7] dark:placeholder:text-[#8E8E93] dark:focus:border-[#0A84FF] dark:focus:bg-[#2C2C2E]"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                aria-label="Limpiar filtro del día"
                className="cursor-pointer absolute right-1.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[#86868B] hover:bg-black/[0.06] hover:text-[#1D1D1F] dark:text-[#8E8E93] dark:hover:bg-white/[0.1] dark:hover:text-[#F5F5F7]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        {/* Scrollable Courses list or empty state */}
        <div className="mt-3.5 min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
          {items.length === 0 ? (
            <div className="rounded-[14px] bg-[#F5F5F7] px-3.5 py-4 text-[12.5px] text-[#6E6E73] dark:bg-white/[0.05] dark:text-[#A1A1A6]">
              {holidayName
                ? 'Esta jornada corresponde a un feriado de Uruguay y se saltea automáticamente en el cálculo del calendario perpetuo.'
                : isSunday
                  ? 'Los domingos se saltean automáticamente al proyectar las fechas del calendario perpetuo.'
                  : 'No hay parciales ni exámenes asignados a esta fecha en los períodos cargados.'}
            </div>
          ) : displayedItems.length === 0 ? (
            <div className="rounded-[14px] bg-[#F5F5F7] px-3.5 py-4 text-center text-[12.5px] text-[#6E6E73] dark:bg-white/[0.05] dark:text-[#A1A1A6]">
              No encontramos materias que coincidan con “{filterQuery}”.
            </div>
          ) : (
            displayedItems.map((course) => {
              const palette = COURSE_PALETTES[course.colorIndex % COURSE_PALETTES.length];
              const isSelected = isItemSelected(course);
              const timeLabel =
                course.startTime && course.endTime
                  ? `${course.startTime} – ${course.endTime}`
                  : course.startTime ?? null;

              return (
                <div
                  key={`${course.scheduleKey}-${course.id}`}
                  style={{
                    backgroundColor: palette.bg,
                    boxShadow: isSelected ? `inset 0 0 0 1.5px ${palette.accent}` : undefined,
                  }}
                  className="relative overflow-hidden rounded-[14px] py-2.5 pl-4 pr-3 transition-all duration-150"
                >
                  {/* Vertical left accent bar */}
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: palette.accent }}
                    className="absolute bottom-2.5 left-1.5 top-2.5 w-[3.5px] rounded-full"
                  />

                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p
                        style={{ color: palette.text }}
                        className="text-[13.5px] font-semibold leading-snug"
                      >
                        {course.name}
                      </p>
                      {course.isCustom && course.evaluationType ? (
                        <p
                          style={{ color: palette.subtext }}
                          className="mt-0.5 text-[11.5px] font-medium"
                        >
                          {course.evaluationType}
                        </p>
                      ) : (
                        isMultiPeriod && (
                          <p
                            style={{ color: palette.subtext }}
                            className="mt-0.5 text-[11px] font-medium opacity-85"
                          >
                            {course.scheduleShortLabel} · Día {course.perpetualDay}
                          </p>
                        )
                      )}
                      {(timeLabel || course.room) && (
                        <div
                          style={{ color: palette.subtext }}
                          className="mt-1 space-y-0.5 text-[12px]"
                        >
                          {timeLabel && (
                            <p className="tabular-nums flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 shrink-0 opacity-80" />
                              <span>{timeLabel}</span>
                            </p>
                          )}
                          {course.room && (
                            <p className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0 opacity-80" />
                              <span className="truncate">{course.room}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {course.isCustom ? (
                      <button
                        type="button"
                        onClick={() => onRemoveCustomEvaluation(course.id)}
                        className="cursor-pointer inline-flex shrink-0 items-center gap-1 rounded-[9px] bg-white/80 px-2.5 py-1.5 text-[12px] font-medium text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.09)] transition-all duration-150 hover:bg-white whitespace-nowrap dark:bg-black/40 dark:text-[#F5F5F7] dark:hover:bg-black/60"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400" strokeWidth={2.2} />
                        Quitar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onToggleCourse(course.id, course.scheduleKey as ScheduleKey)
                        }
                        aria-pressed={isSelected}
                        className={`cursor-pointer inline-flex shrink-0 items-center gap-1 rounded-[9px] px-2.5 py-1.5 text-[12px] font-medium transition-all duration-150 whitespace-nowrap ${
                          isSelected
                            ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.09)] hover:bg-white/90 dark:bg-black/45 dark:text-[#F5F5F7] dark:hover:bg-black/60'
                            : 'bg-white/75 text-[#1D1D1F] hover:bg-white dark:bg-black/30 dark:text-[#F5F5F7]/90 dark:hover:bg-black/50'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#0071E3] dark:text-[#409CFF]" strokeWidth={2.5} />
                            Quitar
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                            Sumar
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Single quiet note when Bedelía hasn't published times/rooms for perpetual schedule */}
        {hasOfficialItems && !hasAnyTimeOrRoom && (
          <p className="mt-3 shrink-0 border-t border-black/[0.05] pt-2.5 text-center text-[11.5px] text-[#86868B] dark:border-white/[0.07] dark:text-[#8E8E93]">
            Horario y salón a confirmar por Bedelía
          </p>
        )}
      </motion.div>
    </div>
  );
}
