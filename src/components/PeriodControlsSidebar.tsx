import { Calendar, CalendarDays, List, X } from 'lucide-react';
import type {
  EvaluationMode,
  ExamPeriod,
  PartialNumber,
  Semester,
} from '../data/calendarioPerpetuo';
import { formatCompactDateEs } from '../utils/uruguayCalendar';

interface PeriodControlsSidebarProps {
  mode: EvaluationMode;
  semester: Semester;
  partial: PartialNumber;
  examPeriod: ExamPeriod;
  startDate: string;
  hasStartDate: boolean;
  canOpenCalendar: boolean;
  firstExamIso: string | null;
  lastExamIso: string | null;
  effectiveView: 'calendario' | 'perpetuo';
  isDrawer?: boolean;
  onClose?: () => void;
  onSemesterChange: (semester: Semester) => void;
  onPartialChange: (partial: PartialNumber) => void;
  onExamPeriodChange: (period: ExamPeriod) => void;
  onStartDateChange: (isoDate: string) => void;
  onViewChange: (view: 'calendario' | 'perpetuo') => void;
}

const EXAM_PERIODS: Array<[ExamPeriod, string]> = [
  ['febrero', 'Febrero'],
  ['julio', 'Julio'],
  ['diciembre', 'Diciembre'],
];

export function PeriodControlsSidebar({
  mode,
  semester,
  partial,
  examPeriod,
  startDate,
  hasStartDate,
  canOpenCalendar,
  firstExamIso,
  lastExamIso,
  effectiveView,
  isDrawer = false,
  onClose,
  onSemesterChange,
  onPartialChange,
  onExamPeriodChange,
  onStartDateChange,
  onViewChange,
}: PeriodControlsSidebarProps) {
  return (
    <aside
      aria-label="Configuración del período y fechas"
      className={
        isDrawer
          ? 'flex h-full flex-col overflow-hidden bg-white dark:bg-[#1C1C1E]'
          : 'flex flex-col overflow-hidden rounded-[20px] border border-black/[0.06] bg-white shadow-[0_2px_18px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#1C1C1E] dark:shadow-[0_2px_20px_rgba(0,0,0,0.35)] lg:sticky lg:top-[72px]'
      }
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-black/[0.05] px-5 pb-4 pt-5 dark:border-white/[0.07]">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#0071E3] dark:text-[#0A84FF]" strokeWidth={2.2} />
            <h2 className="font-[var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7]">
              Período y fecha
            </h2>
          </div>
          <p className="mt-0.5 text-[12px] text-[#6E6E73] dark:text-[#A1A1A6]">
            {mode === 'parciales' ? 'Calendario de parciales' : 'Calendario de exámenes'}
          </p>
        </div>

        {isDrawer && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de período y fecha"
            className="cursor-pointer flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-[#6E6E73] transition-colors hover:bg-black/[0.1] hover:text-[#1D1D1F] dark:bg-white/[0.08] dark:text-[#A1A1A6] dark:hover:bg-white/[0.15] dark:hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className={`space-y-5 px-5 py-4 ${isDrawer ? 'flex-1 overflow-y-auto overscroll-contain' : ''}`}>
        {/* Period selectors */}
        {mode === 'parciales' ? (
          <>
            <div>
              <p className="mb-2 text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#8E8E93]">
                Semestre
              </p>
              <div
                role="group"
                aria-label="Semestre"
                className="grid grid-cols-2 gap-1 rounded-[11px] bg-black/[0.045] p-1 dark:bg-white/[0.06]"
              >
                <button
                  type="button"
                  onClick={() => onSemesterChange(1)}
                  aria-pressed={semester === 1}
                  className={`cursor-pointer rounded-[8px] px-2 py-2 text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap ${
                    semester === 1
                      ? 'bg-[#1D1D1F] text-white shadow-[0_1px_4px_rgba(0,0,0,0.16)] dark:bg-[#F5F5F7] dark:text-[#1D1D1F]'
                      : 'text-[#515154] hover:text-[#1D1D1F] dark:text-[#AEAEB2] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  1er Sem.
                </button>
                <button
                  type="button"
                  onClick={() => onSemesterChange(2)}
                  aria-pressed={semester === 2}
                  className={`cursor-pointer rounded-[8px] px-2 py-2 text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap ${
                    semester === 2
                      ? 'bg-[#1D1D1F] text-white shadow-[0_1px_4px_rgba(0,0,0,0.16)] dark:bg-[#F5F5F7] dark:text-[#1D1D1F]'
                      : 'text-[#515154] hover:text-[#1D1D1F] dark:text-[#AEAEB2] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  2do Sem.
                </button>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#8E8E93]">
                Instancia
              </p>
              <div
                role="group"
                aria-label="Instancia de parcial"
                className="grid grid-cols-2 gap-1 rounded-[11px] bg-black/[0.045] p-1 dark:bg-white/[0.06]"
              >
                <button
                  type="button"
                  onClick={() => onPartialChange(1)}
                  aria-pressed={partial === 1}
                  className={`cursor-pointer rounded-[8px] px-2 py-2 text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap ${
                    partial === 1
                      ? 'bg-[#1D1D1F] text-white shadow-[0_1px_4px_rgba(0,0,0,0.16)] dark:bg-[#F5F5F7] dark:text-[#1D1D1F]'
                      : 'text-[#515154] hover:text-[#1D1D1F] dark:text-[#AEAEB2] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  1er Parcial
                </button>
                <button
                  type="button"
                  onClick={() => onPartialChange(2)}
                  aria-pressed={partial === 2}
                  className={`cursor-pointer rounded-[8px] px-2 py-2 text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap ${
                    partial === 2
                      ? 'bg-[#1D1D1F] text-white shadow-[0_1px_4px_rgba(0,0,0,0.16)] dark:bg-[#F5F5F7] dark:text-[#1D1D1F]'
                      : 'text-[#515154] hover:text-[#1D1D1F] dark:text-[#AEAEB2] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  2do Parcial
                </button>
              </div>
            </div>
          </>
        ) : (
          <div>
            <p className="mb-2 text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#8E8E93]">
              Período de exámenes
            </p>
            <div
              role="group"
              aria-label="Período de exámenes"
              className="flex flex-col gap-1 rounded-[11px] bg-black/[0.045] p-1 dark:bg-white/[0.06]"
            >
              {EXAM_PERIODS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onExamPeriodChange(key)}
                  aria-pressed={examPeriod === key}
                  className={`cursor-pointer rounded-[8px] px-3 py-2 text-left text-[13px] font-semibold transition-all duration-150 ${
                    examPeriod === key
                      ? 'bg-[#1D1D1F] text-white shadow-[0_1px_4px_rgba(0,0,0,0.16)] dark:bg-[#F5F5F7] dark:text-[#1D1D1F]'
                      : 'text-[#515154] hover:text-[#1D1D1F] dark:text-[#AEAEB2] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Start Date */}
        <div className="border-t border-black/[0.05] pt-4 dark:border-white/[0.07]">
          <label
            htmlFor={isDrawer ? 'drawer-start-date-input' : 'sidebar-start-date-input'}
            className="mb-2 block text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#8E8E93]"
          >
            Inicio del período
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id={isDrawer ? 'drawer-start-date-input' : 'sidebar-start-date-input'}
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              aria-label="Fecha de inicio del período"
              className="tabular-nums h-10 min-w-0 flex-1 rounded-[10px] border border-black/[0.09] bg-[#F5F5F7]/70 px-2.5 text-[15px] font-medium text-[#1D1D1F] transition-all duration-150 hover:border-black/[0.16] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15 dark:border-white/[0.1] dark:bg-[#2C2C2E]/70 dark:text-[#F5F5F7] dark:hover:border-white/[0.2] dark:focus:border-[#0A84FF] dark:focus:bg-[#2C2C2E] dark:focus:ring-[#0A84FF]/20 lg:h-9 lg:text-[13px]"
            />
            {startDate && (
              <button
                type="button"
                onClick={() => onStartDateChange('')}
                title="Quitar fecha y volver al calendario perpetuo"
                aria-label="Quitar fecha de inicio"
                className="cursor-pointer flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-black/[0.08] bg-white text-[#6E6E73] transition-colors hover:border-black/[0.16] hover:bg-black/[0.03] hover:text-[#1D1D1F] dark:border-white/[0.1] dark:bg-[#2C2C2E] dark:text-[#A1A1A6] dark:hover:border-white/[0.2] dark:hover:bg-white/[0.1] dark:hover:text-[#F5F5F7]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <p className="tabular-nums mt-2 text-[11.5px] leading-snug text-[#86868B] dark:text-[#8E8E93]">
            {hasStartDate && firstExamIso && lastExamIso
              ? `Rango: ${formatCompactDateEs(firstExamIso)} – ${formatCompactDateEs(lastExamIso)}`
              : 'Elegí el día de inicio para proyectar fechas reales.'}
          </p>
        </div>

        {/* View Switcher: Calendario / Perpetuo (desktop sidebar only; mobile has it on the main screen) */}
        {!isDrawer && (
          <div className="border-t border-black/[0.05] pt-4 dark:border-white/[0.07]">
            <p className="mb-2 text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#8E8E93]">
              Vista
            </p>
            <div
              role="group"
              aria-label="Modo de visualización"
              className="grid grid-cols-2 gap-1 rounded-[10px] bg-black/[0.045] p-1 dark:bg-white/[0.06]"
            >
              <button
                type="button"
                disabled={!canOpenCalendar}
                onClick={() => onViewChange('calendario')}
                title={
                  !canOpenCalendar
                    ? 'Cargá una fecha de inicio para ver el calendario'
                    : undefined
                }
                className={`inline-flex items-center justify-center gap-1.5 rounded-[7.5px] py-1.5 text-[12.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                  !canOpenCalendar
                    ? 'cursor-not-allowed text-[#AEAEB2] dark:text-[#636366]'
                    : effectiveView === 'calendario'
                      ? 'cursor-pointer bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]'
                      : 'cursor-pointer text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:text-[#F5F5F7]'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                Calendario
              </button>
              <button
                type="button"
                onClick={() => onViewChange('perpetuo')}
                className={`cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-[7.5px] py-1.5 text-[12.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                  effectiveView === 'perpetuo'
                    ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:text-[#F5F5F7]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Perpetuo
              </button>
            </div>
          </div>
        )}
      </div>

      {isDrawer && onClose && (
        <div className="border-t border-black/[0.05] bg-[#FBFBFD] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] dark:border-white/[0.07] dark:bg-[#161618]">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer flex w-full items-center justify-center rounded-[11px] bg-[#0071E3] px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)] transition-all hover:bg-[#0066CC] active:scale-[0.98] dark:bg-[#0A84FF] dark:hover:bg-[#0071E3]"
          >
            Ver {effectiveView === 'calendario' ? 'calendario' : 'listado perpetuo'}
          </button>
        </div>
      )}
    </aside>
  );
}
