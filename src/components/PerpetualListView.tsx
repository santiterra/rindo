import { AlertTriangle, CalendarDays, Check, Plus } from 'lucide-react';
import { COURSE_PALETTES, type PerpetualCourseItem } from '../data/calendarioPerpetuo';
import {
  formatDurationHoursLabel,
  formatShortDateEs,
  type ResolvedDaySchedule,
} from '../utils/uruguayCalendar';

interface PerpetualListViewProps {
  days: ResolvedDaySchedule[];
  selectedCourseIds: Set<string>;
  onlyMine: boolean;
  hasStartDate?: boolean;
  onToggleCourse: (courseId: string) => void;
  onShowAllCourses: () => void;
  onOpenPeriodDrawer?: () => void;
  onOpenCoursesDrawer?: () => void;
}

function getCourseMetaText(course: PerpetualCourseItem): string | null {
  const durationLabel = formatDurationHoursLabel(course.durationMinutes);
  const timeText =
    course.startTime && course.endTime
      ? `${course.startTime} – ${course.endTime}`
      : course.startTime
        ? course.startTime
        : durationLabel
          ? `Duración: ${durationLabel}`
          : null;

  if (timeText && course.room) {
    return `${timeText} · ${course.room}`;
  }
  if (timeText) {
    return timeText;
  }
  if (course.room) {
    return course.room;
  }
  return null;
}

export function PerpetualListView({
  days,
  selectedCourseIds,
  onlyMine,
  hasStartDate = false,
  onToggleCourse,
  onShowAllCourses,
  onOpenPeriodDrawer,
  onOpenCoursesDrawer,
}: PerpetualListViewProps) {
  const visibleDays = days
    .map((day) => {
      const filteredItems = onlyMine
        ? day.items.filter((item) => selectedCourseIds.has(item.id))
        : day.items;

      // Keep selected courses first for instant visual scan on busy FING days
      const sortedItems = [...filteredItems].sort(
        (a, b) => Number(selectedCourseIds.has(b.id)) - Number(selectedCourseIds.has(a.id))
      );

      const selectedCount = day.items.filter((item) => selectedCourseIds.has(item.id)).length;
      return {
        ...day,
        visibleItems: sortedItems,
        selectedCount,
        hasOverlap: selectedCount >= 2,
      };
    })
    .filter((day) => day.visibleItems.length > 0);

  return (
    <section className="overflow-hidden rounded-[22px] border border-black/[0.06] bg-white shadow-[0_2px_18px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#1C1C1E] dark:shadow-[0_2px_20px_rgba(0,0,0,0.35)]">
      {/* Minimal header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.05] bg-[#FBFBFD] px-4 py-3 dark:border-white/[0.07] dark:bg-[#161618] sm:px-6 sm:py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#0071E3]/[0.09] text-[#0071E3] dark:bg-[#0A84FF]/15 dark:text-[#409CFF]">
            <CalendarDays className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[14px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              Calendario perpetuo
            </p>
            {!hasStartDate && (
              <p className="text-[11.5px] text-[#6E6E73] dark:text-[#A1A1A6] lg:hidden">
                Días hábiles de evaluación (sin fecha de inicio cargada)
              </p>
            )}
          </div>
        </div>

        {!hasStartDate && onOpenPeriodDrawer && (
          <button
            type="button"
            onClick={onOpenPeriodDrawer}
            className="cursor-pointer rounded-[9px] bg-[#0071E3]/10 px-3 py-1.5 text-[12px] font-semibold text-[#0071E3] transition-colors hover:bg-[#0071E3]/15 active:scale-[0.98] dark:bg-[#0A84FF]/15 dark:text-[#409CFF] dark:hover:bg-[#0A84FF]/25 lg:hidden"
          >
            Poner fecha
          </button>
        )}
      </div>

      {visibleDays.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-5 py-14 text-center sm:px-6 sm:py-16">
          <p className="text-[15px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
            No tenés materias seleccionadas en este período
          </p>
          <p className="mt-1 max-w-sm text-[13px] text-[#6E6E73] dark:text-[#A1A1A6]">
            Mostrá todas las materias o buscá tus cursos para armar tu cronograma.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onShowAllCourses}
              className="cursor-pointer rounded-[10px] bg-[#1D1D1F] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-black/80 dark:bg-[#F5F5F7] dark:text-[#1D1D1F] dark:hover:bg-white/90"
            >
              Ver todas las materias
            </button>
            {onOpenCoursesDrawer && (
              <button
                type="button"
                onClick={onOpenCoursesDrawer}
                className="cursor-pointer rounded-[10px] border border-black/[0.1] bg-white px-4 py-2 text-[13px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.04] dark:border-white/[0.12] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C] lg:hidden"
              >
                Buscar en Mis materias
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
          {visibleDays.map((day) => (
            <div
              key={day.perpetualDay}
              className={`grid grid-cols-1 gap-2.5 px-4 py-3.5 transition-colors sm:grid-cols-[120px_1fr] sm:items-start sm:gap-5 sm:px-6 sm:py-4 ${
                day.hasOverlap
                  ? 'bg-amber-50/40 dark:bg-amber-500/[0.08]'
                  : 'hover:bg-black/[0.012] dark:hover:bg-white/[0.02]'
              }`}
            >
              {/* Left day label column */}
              <div className="flex items-center justify-between sm:flex-col sm:items-start sm:pt-1.5">
                <div className="flex items-baseline gap-2 sm:flex-col sm:gap-0.5">
                  <span className="tabular-nums font-[var(--font-display)] text-[15px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                    Día {day.perpetualDay}
                  </span>
                  {day.isoDate && (
                    <span className="tabular-nums text-[12.5px] font-medium text-[#0071E3] dark:text-[#409CFF]">
                      {formatShortDateEs(day.isoDate)}
                    </span>
                  )}
                </div>

                {day.hasOverlap && (
                  <span className="mt-0 inline-flex items-center gap-1 text-[11.5px] font-medium text-amber-700 dark:text-amber-400 sm:mt-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    Solapamiento
                  </span>
                )}
              </div>

              {/* Right courses list */}
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {day.visibleItems.map((course: PerpetualCourseItem) => {
                  const palette = COURSE_PALETTES[course.colorIndex % COURSE_PALETTES.length];
                  const isSelected = selectedCourseIds.has(course.id);
                  const metaText = getCourseMetaText(course);

                  return (
                    <div
                      key={course.id}
                      style={{
                        backgroundColor: palette.bg,
                        boxShadow: isSelected ? `inset 0 0 0 1.5px ${palette.accent}` : undefined,
                      }}
                      className="group relative flex items-center justify-between gap-3 overflow-hidden rounded-[13px] py-2.5 pl-4 pr-3 transition-all duration-150 hover:brightness-[0.98] dark:hover:brightness-110"
                    >
                      {/* Vertical left accent bar */}
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: palette.accent }}
                        className="absolute bottom-2 left-1.5 top-2 w-[3.5px] rounded-full"
                      />

                      <div className="min-w-0">
                        <p
                          style={{ color: palette.text }}
                          title={course.name}
                          className="line-clamp-2 text-[13.5px] font-semibold leading-snug"
                        >
                          {course.name}
                        </p>
                        {metaText && (
                          <p
                            style={{ color: palette.subtext }}
                            className="tabular-nums mt-0.5 truncate text-[12px]"
                          >
                            {metaText}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleCourse(course.id)}
                        aria-pressed={isSelected}
                        aria-label={
                          isSelected
                            ? `Quitar ${course.name} de Mis materias`
                            : `Agregar ${course.name} a Mis materias`
                        }
                        className={`cursor-pointer flex h-8.5 min-w-8.5 shrink-0 items-center justify-center gap-1 rounded-[9px] px-2.5 text-[12px] font-medium transition-all duration-150 active:scale-[0.96] whitespace-nowrap sm:h-8 sm:min-w-0 ${
                          isSelected
                            ? 'bg-white/95 text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)] hover:bg-white dark:bg-black/45 dark:text-[#F5F5F7] dark:hover:bg-black/60'
                            : 'bg-white/60 text-[#1D1D1F]/80 hover:bg-white hover:text-[#1D1D1F] dark:bg-black/30 dark:text-[#F5F5F7]/85 dark:hover:bg-black/50 dark:hover:text-white'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#0071E3] dark:text-[#409CFF]" strokeWidth={2.5} />
                            <span className="hidden sm:inline">Elegida</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                            <span className="hidden sm:inline">Sumar</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
