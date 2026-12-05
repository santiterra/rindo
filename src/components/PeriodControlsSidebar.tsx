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
  firstExamIso: string | null;
  lastExamIso: string | null;
  effectiveView: 'calendario' | 'perpetuo';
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
  firstExamIso,
  lastExamIso,
  effectiveView,
  onSemesterChange,
  onPartialChange,
  onExamPeriodChange,
  onStartDateChange,
  onViewChange,
}: PeriodControlsSidebarProps) {
  return (
    <aside
      aria-label="Configuración del período y fechas"
      className="flex flex-col overflow-hidden rounded-[22px] border border-black/[0.06] bg-white shadow-[0_2px_18px_rgba(0,0,0,0.03)] lg:sticky lg:top-[84px]"
    >
      {/* Header */}
      <div className="border-b border-black/[0.05] px-5 pb-4 pt-5">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#0071E3]" strokeWidth={2.2} />
          <h2 className="font-[var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">
            Período y fecha
          </h2>
        </div>
        <p className="mt-0.5 text-[12px] text-[#6E6E73]">
          {mode === 'parciales' ? 'Calendario de parciales' : 'Calendario de exámenes'}
        </p>
      </div>

      <div className="space-y-5 px-5 py-4">
        {/* Period selectors */}
        {mode === 'parciales' ? (
          <>
            <div>
              <p className="mb-2 text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#86868B]">
                Semestre
              </p>
              <div
                role="group"
                aria-label="Semestre"
                className="grid grid-cols-2 gap-1 rounded-[11px] bg-black/[0.045] p-1"
              >
                <button
                  type="button"
                  onClick={() => onSemesterChange(1)}
                  aria-pressed={semester === 1}
                  className={`cursor-pointer rounded-[8px] px-2 py-2 text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap ${
                    semester === 1
                      ? 'bg-[#1D1D1F] text-white shadow-[0_1px_4px_rgba(0,0,0,0.16)]'
                      : 'text-[#515154] hover:text-[#1D1D1F]'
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
                      ? 'bg-[#1D1D1F] text-white shadow-[0_1px_4px_rgba(0,0,0,0.16)]'
                      : 'text-[#515154] hover:text-[#1D1D1F]'
                  }`}
                >
                  2do Sem.
                </button>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#86868B]">
                Instancia
              </p>
              <div
                role="group"
                aria-label="Instancia de parcial"
                className="grid grid-cols-2 gap-1 rounded-[11px] bg-black/[0.045] p-1"
              >
                <button
                  type="button"
                  onClick={() => onPartialChange(1)}
                  aria-pressed={partial === 1}
                  className={`cursor-pointer rounded-[8px] px-2 py-2 text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap ${
                    partial === 1
                      ? 'bg-[#1D1D1F] text-white shadow-[0_1px_4px_rgba(0,0,0,0.16)]'
                      : 'text-[#515154] hover:text-[#1D1D1F]'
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
                      ? 'bg-[#1D1D1F] text-white shadow-[0_1px_4px_rgba(0,0,0,0.16)]'
                      : 'text-[#515154] hover:text-[#1D1D1F]'
                  }`}
                >
                  2do Parcial
                </button>
              </div>
            </div>
          </>
        ) : (
          <div>
            <p className="mb-2 text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#86868B]">
              Período de exámenes
            </p>
            <div
              role="group"
              aria-label="Período de exámenes"
              className="flex flex-col gap-1 rounded-[11px] bg-black/[0.045] p-1"
            >
              {EXAM_PERIODS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onExamPeriodChange(key)}
                  aria-pressed={examPeriod === key}
                  className={`cursor-pointer rounded-[8px] px-3 py-2 text-left text-[13px] font-semibold transition-all duration-150 ${
                    examPeriod === key
                      ? 'bg-[#1D1D1F] text-white shadow-[0_1px_4px_rgba(0,0,0,0.16)]'
                      : 'text-[#515154] hover:text-[#1D1D1F]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Start Date */}
        <div className="border-t border-black/[0.05] pt-4">
          <label
            htmlFor="sidebar-start-date-input"
            className="mb-2 block text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#86868B]"
          >
            Inicio del período
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="sidebar-start-date-input"
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              aria-label="Fecha de inicio del período"
              className="tabular-nums h-9 min-w-0 flex-1 rounded-[10px] border border-black/[0.09] bg-[#F5F5F7]/70 px-2.5 text-[13px] font-medium text-[#1D1D1F] transition-all duration-150 hover:border-black/[0.16] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15"
            />
            {startDate && (
              <button
                type="button"
                onClick={() => onStartDateChange('')}
                title="Quitar fecha y volver al calendario perpetuo"
                aria-label="Quitar fecha de inicio"
                className="cursor-pointer flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-black/[0.08] bg-white text-[#6E6E73] transition-colors hover:border-black/[0.16] hover:bg-black/[0.03] hover:text-[#1D1D1F]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <p className="tabular-nums mt-2 text-[11.5px] leading-snug text-[#86868B]">
            {hasStartDate && firstExamIso && lastExamIso
              ? `Rango: ${formatCompactDateEs(firstExamIso)} – ${formatCompactDateEs(lastExamIso)}`
              : 'Elegí el día de inicio para proyectar fechas reales.'}
          </p>
        </div>

        {/* View Switcher: Calendario / Perpetuo */}
        <div className="border-t border-black/[0.05] pt-4">
          <p className="mb-2 text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#86868B]">
            Vista
          </p>
          <div
            role="group"
            aria-label="Modo de visualización"
            className="grid grid-cols-2 gap-1 rounded-[10px] bg-black/[0.045] p-1"
          >
            <button
              type="button"
              disabled={!hasStartDate}
              onClick={() => onViewChange('calendario')}
              title={!hasStartDate ? 'Cargá una fecha de inicio para ver el calendario' : undefined}
              className={`inline-flex items-center justify-center gap-1.5 rounded-[7.5px] py-1.5 text-[12.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                !hasStartDate
                  ? 'cursor-not-allowed text-[#AEAEB2]'
                  : effectiveView === 'calendario'
                    ? 'cursor-pointer bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                    : 'cursor-pointer text-[#6E6E73] hover:text-[#1D1D1F]'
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
                  ? 'bg-white text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Perpetuo
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
