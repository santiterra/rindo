import { Calendar, X } from 'lucide-react';
import type { EvaluationMode } from '../data/calendarioPerpetuo';

interface TopBarProps {
  mode: EvaluationMode;
  onModeChange: (mode: EvaluationMode) => void;
  startDate: string;
  onStartDateChange: (value: string) => void;
  suggestedStartDate: string;
  suggestedLabel: string;
}

export function TopBar({
  mode,
  onModeChange,
  startDate,
  onStartDateChange,
  suggestedStartDate,
  suggestedLabel,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:h-16 lg:flex-nowrap lg:py-0">
        {/* Zone 1: Clean Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0071E3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)]">
            <Calendar className="h-4 w-4" strokeWidth={2.2} />
          </div>
          <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-[-0.02em] text-[#1D1D1F] whitespace-nowrap">
            Calendario FING
          </span>
        </div>

        {/* Zone 2: Primary Mode Segmented Control */}
        <nav
          aria-label="Tipo de evaluación"
          className="inline-flex items-center rounded-[11px] bg-black/[0.05] p-1 shrink-0"
        >
          <button
            type="button"
            onClick={() => onModeChange('parciales')}
            className={`cursor-pointer rounded-[8px] px-4 py-1.5 text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
              mode === 'parciales'
                ? 'bg-white text-[#1D1D1F] shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                : 'text-[#6E6E73] hover:text-[#1D1D1F]'
            }`}
          >
            Parciales
          </button>
          <button
            type="button"
            onClick={() => onModeChange('examenes')}
            className={`cursor-pointer rounded-[8px] px-4 py-1.5 text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
              mode === 'examenes'
                ? 'bg-white text-[#1D1D1F] shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                : 'text-[#6E6E73] hover:text-[#1D1D1F]'
            }`}
          >
            Exámenes
          </button>
        </nav>

        {/* Zone 3: Start Date Picker */}
        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="start-date-input"
            className="hidden text-[13px] font-medium text-[#6E6E73] md:inline whitespace-nowrap"
          >
            Inicio del período
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="start-date-input"
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              aria-label="Fecha de inicio del período"
              className="tabular-nums h-9 rounded-[10px] border border-black/[0.09] bg-white px-3 text-[13px] font-medium text-[#1D1D1F] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-150 hover:border-black/[0.16] focus:border-[#0071E3] focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15"
            />
            {startDate && (
              <button
                type="button"
                onClick={() => onStartDateChange('')}
                title="Quitar fecha y volver al calendario perpetuo"
                aria-label="Quitar fecha de inicio"
                className="cursor-pointer flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-black/[0.08] bg-white text-[#6E6E73] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-black/[0.16] hover:bg-black/[0.03] hover:text-[#1D1D1F]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {!startDate && (
            <button
              type="button"
              onClick={() => onStartDateChange(suggestedStartDate)}
              className="cursor-pointer hidden sm:inline-flex items-center rounded-[10px] bg-[#0071E3]/[0.09] px-3 py-2 text-[12.5px] font-medium text-[#0071E3] transition-colors duration-150 hover:bg-[#0071E3]/[0.15] whitespace-nowrap shrink-0"
              title={`Cargar fecha sugerida (${suggestedLabel})`}
            >
              Probar fecha
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
