import { Calendar, Moon, Sun } from 'lucide-react';
import type { EvaluationMode } from '../data/calendarioPerpetuo';

interface TopBarProps {
  mode: EvaluationMode;
  onModeChange: (mode: EvaluationMode) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function TopBar({ mode, onModeChange, isDark, onToggleTheme }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/85 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#1C1C1E]/85">
      <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:grid lg:h-[72px] lg:grid-cols-[1fr_auto_1fr] lg:px-7 lg:py-0">
        {/* Zone 1: Clean Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0 justify-self-start">
          <div className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#0071E3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)] dark:bg-[#0A84FF]">
            <Calendar className="h-4.5 w-4.5" strokeWidth={2.2} />
          </div>
          <span className="font-[var(--font-display)] text-[18px] font-semibold tracking-[-0.025em] text-[#1D1D1F] whitespace-nowrap dark:text-[#F5F5F7]">
            Rindo
          </span>
        </div>

        {/* Zone 2: Prominent Primary Mode Segmented Control */}
        <nav
          aria-label="Tipo de evaluación"
          className="order-3 mx-auto inline-flex items-center gap-1 rounded-[14px] bg-black/[0.06] p-1.5 ring-1 ring-black/[0.04] shrink-0 justify-self-center dark:bg-white/[0.07] dark:ring-white/[0.06] sm:order-none sm:mx-0"
        >
          <button
            type="button"
            onClick={() => onModeChange('parciales')}
            aria-pressed={mode === 'parciales'}
            className={`cursor-pointer rounded-[10px] px-6 py-2 text-[14.5px] font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap ${
              mode === 'parciales'
                ? 'bg-[#0071E3] text-white shadow-[0_2px_10px_rgba(0,113,227,0.34)] dark:bg-[#0A84FF] dark:shadow-[0_2px_10px_rgba(10,132,255,0.4)]'
                : 'text-[#515154] hover:bg-white/60 hover:text-[#1D1D1F] dark:text-[#AEAEB2] dark:hover:bg-white/[0.08] dark:hover:text-[#F5F5F7]'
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
                ? 'bg-[#0071E3] text-white shadow-[0_2px_10px_rgba(0,113,227,0.34)] dark:bg-[#0A84FF] dark:shadow-[0_2px_10px_rgba(10,132,255,0.4)]'
                : 'text-[#515154] hover:bg-white/60 hover:text-[#1D1D1F] dark:text-[#AEAEB2] dark:hover:bg-white/[0.08] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Exámenes
          </button>
        </nav>

        {/* Zone 3: Theme Toggle */}
        <div className="flex items-center justify-end justify-self-end">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="cursor-pointer flex h-9 w-9 items-center justify-center rounded-[11px] border border-black/[0.07] bg-white text-[#515154] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all duration-150 hover:bg-black/[0.04] hover:text-[#1D1D1F] active:scale-[0.96] dark:border-white/[0.1] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" strokeWidth={2.1} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={2.1} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
