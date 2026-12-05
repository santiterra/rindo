import { Calendar } from 'lucide-react';
import type { EvaluationMode } from '../data/calendarioPerpetuo';

interface TopBarProps {
  mode: EvaluationMode;
  onModeChange: (mode: EvaluationMode) => void;
}

export function TopBar({ mode, onModeChange }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:grid lg:h-[72px] lg:grid-cols-[1fr_auto_1fr] lg:px-7 lg:py-0">
        {/* Zone 1: Clean Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0 justify-self-start">
          <div className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#0071E3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)]">
            <Calendar className="h-4.5 w-4.5" strokeWidth={2.2} />
          </div>
          <span className="font-[var(--font-display)] text-[18px] font-semibold tracking-[-0.025em] text-[#1D1D1F] whitespace-nowrap">
            Rindo
          </span>
        </div>

        {/* Zone 2: Prominent Primary Mode Segmented Control */}
        <nav
          aria-label="Tipo de evaluación"
          className="inline-flex items-center gap-1 rounded-[14px] bg-black/[0.06] p-1.5 ring-1 ring-black/[0.04] shrink-0 justify-self-center"
        >
          <button
            type="button"
            onClick={() => onModeChange('parciales')}
            aria-pressed={mode === 'parciales'}
            className={`cursor-pointer rounded-[10px] px-6 py-2 text-[14.5px] font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap ${
              mode === 'parciales'
                ? 'bg-[#0071E3] text-white shadow-[0_2px_10px_rgba(0,113,227,0.34)]'
                : 'text-[#515154] hover:bg-white/60 hover:text-[#1D1D1F]'
            }`}
          >
            Parciales
          </button>
          <button
            type="button"
            onClick={() => onModeChange('examenes')}
            aria-pressed={mode === 'examenes'}
            className={`cursor-pointer rounded-[10px] px-6 py-2 text-[14.5px] font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap ${
              mode === 'examenes'
                ? 'bg-[#0071E3] text-white shadow-[0_2px_10px_rgba(0,113,227,0.34)]'
                : 'text-[#515154] hover:bg-white/60 hover:text-[#1D1D1F]'
            }`}
          >
            Exámenes
          </button>
        </nav>

        {/* Zone 3: Spacer to keep mode switcher centered */}
        <div className="hidden lg:block" aria-hidden="true" />
      </div>
    </header>
  );
}
