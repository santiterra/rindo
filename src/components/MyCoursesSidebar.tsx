import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Download, Plus, Search, X } from 'lucide-react';
import {
  COURSE_PALETTES,
  matchesCourseQuery,
  type PerpetualCourseItem,
} from '../data/calendarioPerpetuo';
import {
  formatShortDateEs,
  type OverlapConflict,
  type ResolvedDaySchedule,
} from '../utils/uruguayCalendar';

interface MyCoursesSidebarProps {
  days: ResolvedDaySchedule[];
  selectedCourseIds: Set<string>;
  conflicts: OverlapConflict[];
  onlyMine: boolean;
  hasStartDate: boolean;
  onOnlyMineChange: (onlyMine: boolean) => void;
  onToggleCourse: (courseId: string) => void;
  onClearSelected: () => void;
  onExportIcs: () => void;
}

interface FlatCourseEntry {
  course: PerpetualCourseItem;
  perpetualDay: number;
  isoDate: string | null;
}

function formatEntryDateMeta(
  perpetualDay: number,
  isoDate: string | null,
  course: PerpetualCourseItem,
  includeEndTime: boolean
): string {
  const baseDate = isoDate ? formatShortDateEs(isoDate) : `Día ${perpetualDay}`;
  if (includeEndTime && course.startTime && course.endTime) {
    return `${baseDate} · ${course.startTime}–${course.endTime}`;
  }
  if (course.startTime) {
    return `${baseDate} · ${course.startTime}`;
  }
  return baseDate;
}

export function MyCoursesSidebar({
  days,
  selectedCourseIds,
  conflicts,
  onlyMine,
  hasStartDate,
  onOnlyMineChange,
  onToggleCourse,
  onClearSelected,
  onExportIcs,
}: MyCoursesSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const overlapDaysSet = useMemo(
    () => new Set(conflicts.map((c) => c.perpetualDay)),
    [conflicts]
  );

  const allEntries: FlatCourseEntry[] = useMemo(() => {
    const list: FlatCourseEntry[] = [];
    for (const day of days) {
      for (const course of day.items) {
        list.push({
          course,
          perpetualDay: day.perpetualDay,
          isoDate: day.isoDate,
        });
      }
    }
    return list;
  }, [days]);

  const selectedEntries = useMemo(
    () => allEntries.filter((entry) => selectedCourseIds.has(entry.course.id)),
    [allEntries, selectedCourseIds]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return allEntries.filter(({ course }) => matchesCourseQuery(course, q));
  }, [allEntries, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;
  const canExport = hasStartDate && selectedEntries.length > 0;

  return (
    <aside
      aria-label="Panel de Mis materias"
      className="flex flex-col overflow-hidden rounded-[22px] border border-black/[0.06] bg-white shadow-[0_2px_18px_rgba(0,0,0,0.03)] lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-108px)] lg:w-[320px] lg:shrink-0"
    >
      {/* Header */}
      <div className="border-b border-black/[0.05] px-5 pb-4 pt-5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="font-[var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">
              Mis materias
            </h2>
            <p className="tabular-nums mt-0.5 text-[12px] text-[#6E6E73]">
              {selectedEntries.length}{' '}
              {selectedEntries.length === 1 ? 'seleccionada' : 'seleccionadas'}
              {conflicts.length > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium text-amber-700">
                    {conflicts.length}{' '}
                    {conflicts.length === 1 ? 'solapamiento' : 'solapamientos'}
                  </span>
                </>
              )}
            </p>
          </div>

          {selectedEntries.length > 0 && (
            <button
              type="button"
              onClick={onClearSelected}
              className="cursor-pointer text-[12px] font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F]"
            >
              Limpiar
            </button>
          )}
        </div>

        {/* Filter Segmented Control: Todas vs Solo mis materias */}
        <div
          role="group"
          aria-label="Filtrar vista principal"
          className="mt-3.5 grid grid-cols-2 rounded-[10px] bg-black/[0.045] p-1"
        >
          <button
            type="button"
            onClick={() => onOnlyMineChange(false)}
            className={`cursor-pointer rounded-[7.5px] py-1.5 text-[12.5px] font-medium transition-all duration-150 whitespace-nowrap ${
              !onlyMine
                ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                : 'text-[#6E6E73] hover:text-[#1D1D1F]'
            }`}
          >
            Todas
          </button>
          <button
            type="button"
            onClick={() => onOnlyMineChange(true)}
            className={`cursor-pointer rounded-[7.5px] py-1.5 text-[12.5px] font-medium transition-all duration-150 whitespace-nowrap ${
              onlyMine
                ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                : 'text-[#6E6E73] hover:text-[#1D1D1F]'
            }`}
          >
            Solo mis materias
          </button>
        </div>

        {/* Search Input */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar materia o sigla..."
            aria-label="Buscar materia"
            className="h-9 w-full rounded-[10px] border border-black/[0.08] bg-[#F5F5F7]/70 pl-9 pr-8 text-[13px] text-[#1D1D1F] placeholder:text-[#86868B] transition-all duration-150 focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Borrar búsqueda"
              className="cursor-pointer absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[#86868B] hover:bg-black/[0.06] hover:text-[#1D1D1F]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body: Search Results OR Selected Courses */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5">
        {isSearching ? (
          <div>
            <p className="mb-2 px-1 text-[11.5px] font-medium text-[#86868B]">
              Resultados ({searchResults.length})
            </p>
            {searchResults.length === 0 ? (
              <p className="px-1 py-6 text-center text-[13px] text-[#6E6E73]">
                No encontramos materias que coincidan con “{searchQuery}”.
              </p>
            ) : (
              <div className="space-y-2">
                {searchResults.map(({ course, perpetualDay, isoDate }) => {
                  const palette = COURSE_PALETTES[course.colorIndex % COURSE_PALETTES.length];
                  const isSelected = selectedCourseIds.has(course.id);

                  return (
                    <button
                      key={`${course.id}-${perpetualDay}`}
                      type="button"
                      onClick={() => onToggleCourse(course.id)}
                      style={{
                        backgroundColor: palette.bg,
                        boxShadow: isSelected
                          ? `inset 0 0 0 1.5px ${palette.accent}`
                          : undefined,
                      }}
                      className="cursor-pointer relative flex w-full items-center justify-between gap-2.5 overflow-hidden rounded-[12px] py-2.5 pl-3.5 pr-2.5 text-left transition-all duration-150 hover:brightness-[0.98]"
                    >
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: palette.accent }}
                        className="absolute bottom-2 left-1.5 top-2 w-[3px] rounded-full"
                      />
                      <div className="min-w-0">
                        <p
                          style={{ color: palette.text }}
                          className="truncate text-[13px] font-semibold"
                        >
                          {course.name}
                        </p>
                        <p
                          style={{ color: palette.subtext }}
                          className="tabular-nums mt-0.5 text-[11.5px]"
                        >
                          {formatEntryDateMeta(perpetualDay, isoDate, course, false)}
                        </p>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          isSelected
                            ? 'bg-[#0071E3] text-white'
                            : 'bg-white/80 text-[#1D1D1F]'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                        ) : (
                          <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : selectedEntries.length === 0 ? (
          <div className="rounded-[15px] bg-[#F5F5F7]/75 px-4 py-6 text-center">
            <p className="text-[13.5px] font-medium text-[#1D1D1F]">Tu lista está vacía</p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#6E6E73]">
              Buscá una materia arriba o hacé clic sobre cualquier materia del calendario para
              agregarla.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {selectedEntries.map(({ course, perpetualDay, isoDate }) => {
              const palette = COURSE_PALETTES[course.colorIndex % COURSE_PALETTES.length];
              const isOverlapping = overlapDaysSet.has(perpetualDay);

              return (
                <div
                  key={`${course.id}-${perpetualDay}`}
                  style={{ backgroundColor: palette.bg }}
                  className="group relative flex items-start justify-between gap-2 overflow-hidden rounded-[13px] py-2.5 pl-3.5 pr-2.5 transition-all duration-150"
                >
                  {/* Vertical left accent bar */}
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: palette.accent }}
                    className="absolute bottom-2 left-1.5 top-2 w-[3px] rounded-full"
                  />

                  <div className="min-w-0">
                    <p
                      style={{ color: palette.text }}
                      className="truncate text-[13px] font-semibold leading-snug"
                    >
                      {course.name}
                    </p>
                    <p
                      style={{ color: palette.subtext }}
                      className="tabular-nums mt-0.5 text-[11.5px]"
                    >
                      {formatEntryDateMeta(perpetualDay, isoDate, course, true)}
                    </p>
                    {isOverlapping && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                        <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600" />
                        Coincide con otra materia
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleCourse(course.id)}
                    aria-label={`Quitar ${course.name}`}
                    className="cursor-pointer mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#6E6E73] opacity-70 transition-all hover:bg-white/80 hover:text-[#1D1D1F] hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer: Export .ics action */}
      <div className="border-t border-black/[0.05] bg-[#FBFBFD] px-5 py-4">
        <button
          type="button"
          onClick={onExportIcs}
          disabled={!canExport}
          className={`flex w-full items-center justify-center gap-2 rounded-[11px] px-4 py-2.5 text-[13px] font-medium transition-all duration-150 ${
            canExport
              ? 'cursor-pointer bg-[#0071E3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)] hover:bg-[#0066CC] active:scale-[0.98]'
              : 'cursor-not-allowed bg-black/[0.05] text-[#86868B]'
          }`}
        >
          <Download className="h-4 w-4" />
          Exportar fechas (.ics)
        </button>
        <p className="mt-2 text-center text-[11.5px] leading-snug text-[#86868B]">
          {!hasStartDate
            ? 'Cargá una fecha de inicio para descargar el archivo de calendario.'
            : selectedEntries.length === 0
            ? 'Elegí al menos una materia para exportar.'
            : 'Compatible con Apple Calendar, Google Calendar y Outlook.'}
        </p>
      </div>
    </aside>
  );
}
