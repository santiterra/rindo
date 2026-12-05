import { Calendar, Cloud, Moon, Sun } from 'lucide-react';
import type { EvaluationMode } from '../data/calendarioPerpetuo';
import type { SyncStatus } from './SyncModal';

interface TopBarProps {
  mode: EvaluationMode;
  onModeChange: (mode: EvaluationMode) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  syncCode: string | null;
  syncStatus: SyncStatus;
  onOpenSync: () => void;
}

export function TopBar({
  mode,
  onModeChange,
  isDark,
  onToggleTheme,
  syncCode,
  syncStatus,
  onOpenSync,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/85 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#1C1C1E]/85">
      <div className="mx-auto flex h-[54px] max-w-[1800px] items-center justify-between gap-2 px-3.5 sm:h-[58px] sm:gap-3 sm:px-6 lg:grid lg:h-[60px] lg:grid-cols-[1fr_auto_1fr] lg:px-7">
        {/* Zone 1: Clean Brand Wordmark */}
        <div className="flex items-center gap-2 shrink-0 justify-self-start sm:gap-2.5">
          <div className="flex h-7.5 w-7.5 items-center justify-center rounded-[9px] bg-[#0071E3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)] dark:bg-[#0A84FF] sm:h-8 sm:w-8 sm:rounded-[10px]">
            <Calendar className="h-4 w-4" strokeWidth={2.2} />
          </div>
          <span className="hidden font-[var(--font-display)] text-[16px] font-semibold tracking-[-0.025em] text-[#1D1D1F] whitespace-nowrap dark:text-[#F5F5F7] min-[360px]:inline sm:text-[17px]">
            Rindo
          </span>
        </div>

        {/* Zone 2: Prominent Primary Mode Segmented Control */}
        <nav
          aria-label="Tipo de evaluación"
          className="inline-flex items-center gap-0.5 rounded-[11px] bg-black/[0.06] p-1 ring-1 ring-black/[0.04] shrink-0 justify-self-center dark:bg-white/[0.07] dark:ring-white/[0.06] sm:gap-1 sm:rounded-[12px]"
        >
          <button
            type="button"
            onClick={() => onModeChange('parciales')}
            aria-pressed={mode === 'parciales'}
            className={`cursor-pointer rounded-[8px] px-3 py-1 text-[12.5px] font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap sm:rounded-[9px] sm:px-5 sm:py-1.5 sm:text-[13.5px] ${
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
            className={`cursor-pointer rounded-[8px] px-3 py-1 text-[12.5px] font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap sm:rounded-[9px] sm:px-5 sm:py-1.5 sm:text-[13.5px] ${
              mode === 'examenes'
                ? 'bg-[#0071E3] text-white shadow-[0_2px_10px_rgba(0,113,227,0.34)] dark:bg-[#0A84FF] dark:shadow-[0_2px_10px_rgba(10,132,255,0.4)]'
                : 'text-[#515154] hover:bg-white/60 hover:text-[#1D1D1F] dark:text-[#AEAEB2] dark:hover:bg-white/[0.08] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Exámenes
          </button>
        </nav>

        {/* Zone 3: Sync Button + Theme Toggle */}
        <div className="flex items-center justify-end gap-1.5 shrink-0 justify-self-end sm:gap-2">
          <button
            type="button"
            onClick={onOpenSync}
            aria-label="Sincronizar dispositivos"
            title={syncCode ? 'Sincronización activa' : 'Sincronizar dispositivos'}
            className="cursor-pointer relative flex h-8.5 items-center gap-1.5 rounded-[10px] border border-black/[0.07] bg-white px-2.5 text-[12.5px] font-medium text-[#515154] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all duration-150 hover:bg-black/[0.04] hover:text-[#1D1D1F] active:scale-[0.97] dark:border-white/[0.1] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C] sm:h-9 sm:rounded-[11px] sm:px-3"
          >
            <Cloud className="h-4 w-4 shrink-0" strokeWidth={2.1} />
            <span className="hidden sm:inline">Sincronizar</span>
            {syncCode && (
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  syncStatus === 'error'
                    ? 'bg-rose-500'
                    : syncStatus === 'syncing'
                      ? 'animate-pulse bg-amber-400'
                      : 'bg-emerald-500'
                }`}
              />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="cursor-pointer flex h-8.5 w-8.5 items-center justify-center rounded-[10px] border border-black/[0.07] bg-white text-[#515154] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all duration-150 hover:bg-black/[0.04] hover:text-[#1D1D1F] active:scale-[0.96] dark:border-white/[0.1] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C] sm:h-9 sm:w-9 sm:rounded-[11px]"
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
