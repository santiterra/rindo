import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  Download,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  COURSE_PALETTES,
  matchesCourseQuery,
  type PerpetualCourseItem,
} from '../data/calendarioPerpetuo';
import {
  computeEndTimeFromDuration,
  formatDurationHoursLabel,
  formatShortDateEs,
  type CustomEvaluation,
  type OverlapConflict,
  type ResolvedDaySchedule,
} from '../utils/uruguayCalendar';

interface MyCoursesSidebarProps {
  days: ResolvedDaySchedule[];
  selectedCourseIds: Set<string>;
  customEvaluations: CustomEvaluation[];
  conflicts: OverlapConflict[];
  onlyMine: boolean;
  hasStartDate: boolean;
  isDrawer?: boolean;
  onClose?: () => void;
  onOnlyMineChange: (onlyMine: boolean) => void;
  onToggleCourse: (courseId: string) => void;
  onAddCustomEvaluation: (data: {
    name: string;
    evaluationType: string;
    isoDate: string;
    startTime?: string;
    durationMinutes?: number;
    room?: string;
  }) => void;
  onRemoveCustomEvaluation: (id: string) => void;
  onJumpToDate: (isoDate: string) => void;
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
  const durationLabel = formatDurationHoursLabel(course.durationMinutes);
  if (durationLabel) {
    return `${baseDate} · ${durationLabel}`;
  }
  return baseDate;
}

export function MyCoursesSidebar({
  days,
  selectedCourseIds,
  customEvaluations,
  conflicts,
  onlyMine,
  hasStartDate,
  isDrawer = false,
  onClose,
  onOnlyMineChange,
  onToggleCourse,
  onAddCustomEvaluation,
  onRemoveCustomEvaluation,
  onJumpToDate,
  onClearSelected,
  onExportIcs,
}: MyCoursesSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customType, setCustomType] = useState('');
  const [customDate, setCustomDate] = useState('');
  const [customStartTime, setCustomStartTime] = useState('');
  const [customDurationHours, setCustomDurationHours] = useState('');
  const [customRoom, setCustomRoom] = useState('');

  const overlapDaysSet = useMemo(
    () => new Set(conflicts.filter((c) => c.perpetualDay > 0).map((c) => c.perpetualDay)),
    [conflicts]
  );

  const overlapDatesSet = useMemo(
    () => new Set(conflicts.map((c) => c.isoDate).filter((d): d is string => Boolean(d))),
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

  const sortedCustomEvaluations = useMemo(
    () => [...customEvaluations].sort((a, b) => a.isoDate.localeCompare(b.isoDate)),
    [customEvaluations]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return allEntries.filter(({ course }) => matchesCourseQuery(course, q));
  }, [allEntries, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;
  const totalSelectedCount = selectedEntries.length + customEvaluations.length;
  const canExport =
    (hasStartDate && selectedEntries.length > 0) || customEvaluations.length > 0;
  const canSubmitCustom =
    customName.trim().length > 0 &&
    customType.trim().length > 0 &&
    customDate.trim().length > 0;

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmitCustom) return;
    const parsedHours = Number(customDurationHours.replace(',', '.'));
    const durationMinutes =
      customDurationHours.trim() && Number.isFinite(parsedHours) && parsedHours > 0
        ? Math.round(parsedHours * 60)
        : undefined;
    onAddCustomEvaluation({
      name: customName.trim(),
      evaluationType: customType.trim(),
      isoDate: customDate.trim(),
      startTime: customStartTime.trim() || undefined,
      durationMinutes,
      room: customRoom.trim() || undefined,
    });
    setCustomName('');
    setCustomType('');
    setCustomDate('');
    setCustomStartTime('');
    setCustomDurationHours('');
    setCustomRoom('');
    setIsAddingCustom(false);
  };

  return (
    <aside
      aria-label="Panel de Mis materias"
      className={
        isDrawer
          ? 'flex h-full flex-col overflow-hidden bg-white dark:bg-[#1C1C1E]'
          : 'flex flex-col overflow-hidden rounded-[20px] border border-black/[0.06] bg-white shadow-[0_2px_18px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#1C1C1E] dark:shadow-[0_2px_20px_rgba(0,0,0,0.35)] lg:sticky lg:top-[72px] lg:max-h-[calc(100vh-88px)]'
      }
    >
      {/* Header */}
      <div className="border-b border-black/[0.05] px-5 pb-4 pt-5 dark:border-white/[0.07]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-[var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7]">
              Mis materias
            </h2>
            <p className="tabular-nums mt-0.5 text-[12px] text-[#6E6E73] dark:text-[#A1A1A6]">
              {totalSelectedCount}{' '}
              {totalSelectedCount === 1 ? 'seleccionada' : 'seleccionadas'}
              {conflicts.length > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium text-amber-700 dark:text-amber-400">
                    {conflicts.length}{' '}
                    {conflicts.length === 1 ? 'solapamiento' : 'solapamientos'}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {selectedEntries.length > 0 && (
              <button
                type="button"
                onClick={onClearSelected}
                className="cursor-pointer rounded-[7px] px-2 py-1 text-[12px] font-medium text-[#6E6E73] transition-colors hover:bg-black/[0.04] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:bg-white/[0.08] dark:hover:text-[#F5F5F7]"
              >
                Limpiar
              </button>
            )}

            {isDrawer && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar Mis materias"
                className="cursor-pointer flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-[#6E6E73] transition-colors hover:bg-black/[0.1] hover:text-[#1D1D1F] dark:bg-white/[0.08] dark:text-[#A1A1A6] dark:hover:bg-white/[0.15] dark:hover:text-[#F5F5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Segmented Control: Todas vs Solo mis materias (desktop sidebar only) */}
        {!isDrawer && (
          <div
            role="group"
            aria-label="Filtrar vista principal"
            className="mt-3.5 grid grid-cols-2 rounded-[10px] bg-black/[0.045] p-1 dark:bg-white/[0.06]"
          >
            <button
              type="button"
              onClick={() => onOnlyMineChange(false)}
              className={`cursor-pointer rounded-[7.5px] py-1.5 text-[12.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                !onlyMine
                  ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => onOnlyMineChange(true)}
              className={`cursor-pointer rounded-[7.5px] py-1.5 text-[12.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                onlyMine
                  ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Solo mis materias
            </button>
          </div>
        )}

        {/* Search Input */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B] dark:text-[#8E8E93]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar materia o sigla..."
            aria-label="Buscar materia"
            className="h-10 w-full rounded-[10px] border border-black/[0.08] bg-[#F5F5F7]/70 pl-9 pr-8 text-[15px] text-[#1D1D1F] placeholder:text-[#86868B] transition-all duration-150 focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15 dark:border-white/[0.1] dark:bg-[#2C2C2E]/70 dark:text-[#F5F5F7] dark:placeholder:text-[#8E8E93] dark:focus:border-[#0A84FF] dark:focus:bg-[#2C2C2E] dark:focus:ring-[#0A84FF]/20 lg:h-9 lg:text-[13px]"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Borrar búsqueda"
              className="cursor-pointer absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#86868B] hover:bg-black/[0.06] hover:text-[#1D1D1F] dark:text-[#8E8E93] dark:hover:bg-white/[0.1] dark:hover:text-[#F5F5F7]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body: Search Results OR Selected Courses + Custom Evaluations */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3.5">
        {isSearching ? (
          <div>
            <p className="mb-2 px-1 text-[11.5px] font-medium text-[#86868B] dark:text-[#8E8E93]">
              Resultados ({searchResults.length})
            </p>
            {searchResults.length === 0 ? (
              <p className="px-1 py-6 text-center text-[13px] text-[#6E6E73] dark:text-[#A1A1A6]">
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
                      className="cursor-pointer relative flex w-full items-center justify-between gap-2.5 overflow-hidden rounded-[12px] py-2.5 pl-3.5 pr-2.5 text-left transition-all duration-150 hover:brightness-[0.98] dark:hover:brightness-110"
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
                            ? 'bg-[#0071E3] text-white dark:bg-[#0A84FF]'
                            : 'bg-white/80 text-[#1D1D1F] dark:bg-black/35 dark:text-[#F5F5F7]'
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
        ) : totalSelectedCount === 0 ? (
          <div className="rounded-[15px] bg-[#F5F5F7]/75 px-4 py-6 text-center dark:bg-white/[0.04]">
            <p className="text-[13.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              Tu lista está vacía
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#6E6E73] dark:text-[#A1A1A6]">
              Buscá una materia arriba, hacé clic en el calendario o agregá una fecha abajo.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedEntries.length > 0 && (
              <div className="space-y-2">
                {selectedEntries.map(({ course, perpetualDay, isoDate }) => {
                  const palette = COURSE_PALETTES[course.colorIndex % COURSE_PALETTES.length];
                  const isOverlapping =
                    overlapDaysSet.has(perpetualDay) ||
                    (isoDate ? overlapDatesSet.has(isoDate) : false);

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
                        {course.room && (
                          <p
                            style={{ color: palette.subtext }}
                            className="mt-0.5 truncate text-[11px] opacity-85"
                          >
                            {course.room}
                          </p>
                        )}
                        {isOverlapping && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                            <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" />
                            Coincide con otra evaluación
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleCourse(course.id)}
                        aria-label={`Quitar ${course.name}`}
                        className="cursor-pointer mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#6E6E73] opacity-70 transition-all hover:bg-white/80 hover:text-[#1D1D1F] hover:opacity-100 dark:text-[#AEAEB2] dark:hover:bg-black/35 dark:hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Custom Evaluations Section */}
            {sortedCustomEvaluations.length > 0 && (
              <div className="space-y-2">
                {selectedEntries.length > 0 && (
                  <p className="px-1 pt-1 text-[11px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#8E8E93]">
                    Otras fechas
                  </p>
                )}
                {sortedCustomEvaluations.map((ev) => {
                  const palette = COURSE_PALETTES[ev.colorIndex % COURSE_PALETTES.length];
                  const isOverlapping = overlapDatesSet.has(ev.isoDate);

                  return (
                    <div
                      key={ev.id}
                      style={{ backgroundColor: palette.bg }}
                      className="group relative flex items-start justify-between gap-2 overflow-hidden rounded-[13px] py-2.5 pl-3.5 pr-2.5 transition-all duration-150"
                    >
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: palette.accent }}
                        className="absolute bottom-2 left-1.5 top-2 w-[3px] rounded-full"
                      />

                      <button
                        type="button"
                        onClick={() => onJumpToDate(ev.isoDate)}
                        className="cursor-pointer min-w-0 flex-1 text-left"
                        title={`Ver ${ev.name} en el calendario`}
                      >
                        <p
                          style={{ color: palette.text }}
                          className="truncate text-[13px] font-semibold leading-snug"
                        >
                          {ev.name}
                        </p>
                        <p
                          style={{ color: palette.subtext }}
                          className="tabular-nums mt-0.5 truncate text-[11.5px]"
                        >
                          {formatShortDateEs(ev.isoDate)} · {ev.evaluationType}
                          {ev.startTime
                            ? (() => {
                                const end =
                                  ev.durationMinutes !== undefined
                                    ? computeEndTimeFromDuration(ev.startTime, ev.durationMinutes)
                                    : ev.endTime;
                                return ` · ${end ? `${ev.startTime}–${end}` : ev.startTime}`;
                              })()
                            : (() => {
                                const dur = formatDurationHoursLabel(ev.durationMinutes);
                                return dur ? ` · ${dur}` : '';
                              })()}
                        </p>
                        {ev.room && (
                          <p
                            style={{ color: palette.subtext }}
                            className="mt-0.5 truncate text-[11px] opacity-85"
                          >
                            {ev.room}
                          </p>
                        )}
                        {isOverlapping && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                            <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" />
                            Coincide con otra evaluación
                          </p>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveCustomEvaluation(ev.id)}
                        aria-label={`Eliminar ${ev.name}`}
                        className="cursor-pointer mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#6E6E73] opacity-70 transition-all hover:bg-white/80 hover:text-[#1D1D1F] hover:opacity-100 dark:text-[#AEAEB2] dark:hover:bg-black/35 dark:hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer: Add Custom Date + Export .ics action */}
      <div className="border-t border-black/[0.05] bg-[#FBFBFD] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-white/[0.07] dark:bg-[#161618]">
        {/* Inline Collapsible Form for Custom Evaluation */}
        <AnimatePresence initial={false}>
          {isAddingCustom && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleCustomSubmit}
              className="overflow-hidden"
            >
              <div className="mb-3 space-y-2.5 rounded-[13px] border border-black/[0.07] bg-white p-3 dark:border-white/[0.08] dark:bg-[#2C2C2E]/60">
                <div>
                  <label
                    htmlFor="custom-eval-name"
                    className="mb-1 block text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
                  >
                    Materia
                  </label>
                  <input
                    id="custom-eval-name"
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Ej: Taller de Programación"
                    className="h-8.5 w-full rounded-[8px] border border-black/[0.09] bg-[#F5F5F7]/70 px-2.5 text-[12.5px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]/15 dark:border-white/[0.1] dark:bg-[#1C1C1E] dark:text-[#F5F5F7] dark:placeholder:text-[#8E8E93] dark:focus:border-[#0A84FF] dark:focus:bg-[#1C1C1E] dark:focus:ring-[#0A84FF]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-eval-type"
                    className="mb-1 block text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
                  >
                    Tipo de evaluación
                  </label>
                  <input
                    id="custom-eval-type"
                    type="text"
                    required
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value)}
                    placeholder="Ej: Defensa, Prueba final, Entrega..."
                    className="h-8.5 w-full rounded-[8px] border border-black/[0.09] bg-[#F5F5F7]/70 px-2.5 text-[12.5px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]/15 dark:border-white/[0.1] dark:bg-[#1C1C1E] dark:text-[#F5F5F7] dark:placeholder:text-[#8E8E93] dark:focus:border-[#0A84FF] dark:focus:bg-[#1C1C1E] dark:focus:ring-[#0A84FF]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-eval-date"
                    className="mb-1 block text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
                  >
                    Fecha
                  </label>
                  <input
                    id="custom-eval-date"
                    type="date"
                    required
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="tabular-nums h-8.5 w-full rounded-[8px] border border-black/[0.09] bg-[#F5F5F7]/70 px-2.5 text-[12.5px] font-medium text-[#1D1D1F] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]/15 dark:border-white/[0.1] dark:bg-[#1C1C1E] dark:text-[#F5F5F7] dark:focus:border-[#0A84FF] dark:focus:bg-[#1C1C1E] dark:focus:ring-[#0A84FF]/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="custom-eval-start-time"
                      className="mb-1 block text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
                    >
                      Hora inicio
                    </label>
                    <input
                      id="custom-eval-start-time"
                      type="time"
                      value={customStartTime}
                      onChange={(e) => setCustomStartTime(e.target.value)}
                      className="tabular-nums h-8.5 w-full rounded-[8px] border border-black/[0.09] bg-[#F5F5F7]/70 px-2 text-[12px] font-medium text-[#1D1D1F] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]/15 dark:border-white/[0.1] dark:bg-[#1C1C1E] dark:text-[#F5F5F7] dark:focus:border-[#0A84FF] dark:focus:bg-[#1C1C1E] dark:focus:ring-[#0A84FF]/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-eval-duration"
                      className="mb-1 block text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
                    >
                      Duración
                    </label>
                    <div className="relative">
                      <input
                        id="custom-eval-duration"
                        type="number"
                        min="0.5"
                        max="12"
                        step="0.5"
                        value={customDurationHours}
                        onChange={(e) => setCustomDurationHours(e.target.value)}
                        className="tabular-nums h-8.5 w-full rounded-[8px] border border-black/[0.09] bg-[#F5F5F7]/70 pl-2.5 pr-7 text-[12.5px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]/15 dark:border-white/[0.1] dark:bg-[#1C1C1E] dark:text-[#F5F5F7] dark:placeholder:text-[#8E8E93] dark:focus:border-[#0A84FF] dark:focus:bg-[#1C1C1E] dark:focus:ring-[#0A84FF]/20"
                      />
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[#86868B] dark:text-[#8E8E93]">
                        hs
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="custom-eval-room"
                    className="mb-1 block text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
                  >
                    Salón
                  </label>
                  <input
                    id="custom-eval-room"
                    type="text"
                    value={customRoom}
                    onChange={(e) => setCustomRoom(e.target.value)}
                    placeholder="Ej: Aulario Salón B01"
                    className="h-8.5 w-full rounded-[8px] border border-black/[0.09] bg-[#F5F5F7]/70 px-2.5 text-[12.5px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]/15 dark:border-white/[0.1] dark:bg-[#1C1C1E] dark:text-[#F5F5F7] dark:placeholder:text-[#8E8E93] dark:focus:border-[#0A84FF] dark:focus:bg-[#1C1C1E] dark:focus:ring-[#0A84FF]/20"
                  />
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsAddingCustom(false)}
                    className="cursor-pointer rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium text-[#6E6E73] transition-colors hover:bg-black/[0.05] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:bg-white/[0.08] dark:hover:text-[#F5F5F7]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={!canSubmitCustom}
                    className={`rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-all ${
                      canSubmitCustom
                        ? 'cursor-pointer bg-[#0071E3] text-white shadow-[0_1px_5px_rgba(0,113,227,0.3)] hover:bg-[#0066CC] dark:bg-[#0A84FF] dark:hover:bg-[#0071E3]'
                        : 'cursor-not-allowed bg-black/[0.06] text-[#86868B] dark:bg-white/[0.08] dark:text-[#636366]'
                    }`}
                  >
                    Sumar
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setIsAddingCustom((prev) => !prev)}
            aria-expanded={isAddingCustom}
            className={`cursor-pointer flex w-full items-center justify-center gap-1.5 rounded-[11px] border px-4 py-2 text-[13px] font-medium transition-all duration-150 ${
              isAddingCustom
                ? 'border-[#0071E3]/30 bg-[#0071E3]/[0.08] text-[#0071E3] dark:border-[#0A84FF]/40 dark:bg-[#0A84FF]/15 dark:text-[#409CFF]'
                : 'border-dashed border-black/[0.14] bg-white text-[#515154] hover:border-[#0071E3]/45 hover:bg-[#0071E3]/[0.04] hover:text-[#0071E3] dark:border-white/[0.16] dark:bg-white/[0.03] dark:text-[#AEAEB2] dark:hover:border-[#0A84FF]/50 dark:hover:bg-[#0A84FF]/10 dark:hover:text-[#409CFF]'
            }`}
          >
            <CalendarPlus className="h-4 w-4 shrink-0" />
            <span>Agregar fecha</span>
          </button>

          <button
            type="button"
            onClick={onExportIcs}
            disabled={!canExport}
            className={`flex w-full items-center justify-center gap-2 rounded-[11px] px-4 py-2.5 text-[13px] font-medium transition-all duration-150 ${
              canExport
                ? 'cursor-pointer bg-[#0071E3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)] hover:bg-[#0066CC] active:scale-[0.98] dark:bg-[#0A84FF] dark:hover:bg-[#0071E3]'
                : 'cursor-not-allowed bg-black/[0.05] text-[#86868B] dark:bg-white/[0.06] dark:text-[#636366]'
            }`}
          >
            <Download className="h-4 w-4" />
            Exportar fechas (.ics)
          </button>
        </div>
        <p className="mt-2 text-center text-[11.5px] leading-snug text-[#86868B] dark:text-[#8E8E93]">
          {!canExport && !hasStartDate && customEvaluations.length === 0
            ? 'Cargá una fecha de inicio o agregá una fecha para exportar.'
            : !canExport
              ? 'Elegí al menos una materia para exportar.'
              : 'Compatible con Apple Calendar, Google Calendar y Outlook.'}
        </p>
      </div>
    </aside>
  );
}
