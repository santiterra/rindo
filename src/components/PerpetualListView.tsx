import { AlertTriangle, CalendarDays, Check, Plus } from 'lucide-react';
import { COURSE_PALETTES, type PerpetualCourseItem } from '../data/calendarioPerpetuo';
import { formatShortDateEs, type ResolvedDaySchedule } from '../utils/uruguayCalendar';

interface PerpetualListViewProps {
  days: ResolvedDaySchedule[];
  selectedCourseIds: Set<string>;
  onlyMine: boolean;
  hasStartDate: boolean;
  suggestedStartDate: string;
  suggestedHint: string;
  onToggleCourse: (courseId: string) => void;
  onApplySuggestedDate: (isoDate: string) => void;
  onShowAllCourses: () => void;
  onOpenCalendar: () => void;
}

function getCourseMetaText(course: PerpetualCourseItem): string | null {
  const timeText =
    course.startTime && course.endTime
      ? `${course.startTime} – ${course.endTime}`
      : course.startTime ?? null;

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
  hasStartDate,
  suggestedStartDate,
  suggestedHint,
  onToggleCourse,
  onApplySuggestedDate,
  onShowAllCourses,
  onOpenCalendar,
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
    <section className="overflow-hidden rounded-[22px] border border-black/[0.06] bg-white shadow-[0_2px_18px_rgba(0,0,0,0.03)]">
      {/* Calm contextual prompt when no start date is loaded yet */}
      {!hasStartDate ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.05] bg-[#FBFBFD] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#0071E3]/[0.09] text-[#0071E3]">
              <CalendarDays className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-[14px] font-medium text-[#1D1D1F]">
                Calendario perpetuo relativo
              </p>
              <p className="text-[12.5px] text-[#6E6E73]">
                Cargá la fecha de inicio arriba para calcular fechas reales salteando domingos y feriados de Uruguay.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onApplySuggestedDate(suggestedStartDate)}
            className="cursor-pointer rounded-[10px] bg-[#0071E3] px-3.5 py-2 text-[12.5px] font-medium text-white shadow-[0_1px_4px_rgba(0,113,227,0.3)] transition-all duration-150 hover:bg-[#0066CC] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            Usar {suggestedHint}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.05] bg-[#FBFBFD] px-5 py-3.5 sm:px-6">
          <p className="text-[13px] text-[#6E6E73]">
            Mostrando orden perpetuo con fechas ya calculadas
          </p>
          <button
            type="button"
            onClick={onOpenCalendar}
            className="cursor-pointer text-[13px] font-medium text-[#0071E3] transition-colors hover:text-[#005BB5] whitespace-nowrap"
          >
            Ver en calendario mensual
          </button>
        </div>
      )}

      {visibleDays.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <p className="text-[15px] font-medium text-[#1D1D1F]">
            No tenés materias seleccionadas en este período
          </p>
          <p className="mt-1 max-w-sm text-[13px] text-[#6E6E73]">
            Mostrá todas las materias o elegí algunas desde el buscador lateral para armar tu cronograma.
          </p>
          <button
            type="button"
            onClick={onShowAllCourses}
            className="cursor-pointer mt-4 rounded-[10px] bg-[#1D1D1F] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-black/80"
          >
            Ver todas las materias
          </button>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.05]">
          {visibleDays.map((day) => (
            <div
              key={day.perpetualDay}
              className={`grid grid-cols-1 gap-3 px-5 py-4 transition-colors sm:grid-cols-[128px_1fr] sm:items-start sm:gap-5 sm:px-6 ${
                day.hasOverlap ? 'bg-amber-50/40' : 'hover:bg-black/[0.012]'
              }`}
            >
              {/* Left day label column */}
              <div className="flex items-center justify-between sm:flex-col sm:items-start sm:pt-1">
                <div className="flex items-baseline gap-2 sm:flex-col sm:gap-0.5">
                  <span className="tabular-nums font-[var(--font-display)] text-[15px] font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                    Día {day.perpetualDay}
                  </span>
                  {day.isoDate ? (
                    <span className="tabular-nums text-[12.5px] font-medium text-[#0071E3]">
                      {formatShortDateEs(day.isoDate)}
                    </span>
                  ) : (
                    <span className="text-[12px] text-[#86868B]">
                      {day.visibleItems.length}{' '}
                      {day.visibleItems.length === 1 ? 'materia' : 'materias'}
                    </span>
                  )}
                </div>

                {day.hasOverlap && (
                  <span className="mt-0 inline-flex items-center gap-1 text-[11.5px] font-medium text-amber-700 sm:mt-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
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
                      className="group relative flex items-center justify-between gap-3 overflow-hidden rounded-[13px] py-2.5 pl-4 pr-3 transition-all duration-150 hover:brightness-[0.98]"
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
                        className={`cursor-pointer flex h-8 shrink-0 items-center gap-1 rounded-[9px] px-2.5 text-[12px] font-medium transition-all duration-150 whitespace-nowrap ${
                          isSelected
                            ? 'bg-white/95 text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)] hover:bg-white'
                            : 'bg-white/60 text-[#1D1D1F]/80 hover:bg-white hover:text-[#1D1D1F]'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#0071E3]" strokeWidth={2.5} />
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
