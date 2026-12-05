import { AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { formatShortDateEs, type OverlapConflict } from '../utils/uruguayCalendar';

interface OverlapBannerProps {
  conflicts: OverlapConflict[];
  canJumpToDate: boolean;
  onJumpToDate: (isoDate: string) => void;
}

export function OverlapBanner({
  conflicts,
  canJumpToDate,
  onJumpToDate,
}: OverlapBannerProps) {
  if (conflicts.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      role="alert"
      className="rounded-[18px] border border-amber-300/75 bg-amber-50/90 px-4 py-3.5 shadow-[0_2px_10px_rgba(217,119,6,0.07)] sm:px-5"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-amber-500/15 text-amber-700">
          <AlertTriangle className="h-4 w-4" strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-[var(--font-display)] text-[13.5px] font-semibold text-amber-950">
            {conflicts.length === 1
              ? 'Solapamiento detectado en Mis materias'
              : `${conflicts.length} días con solapamiento en Mis materias`}
          </p>
          <ul className="mt-1.5 space-y-1.5">
            {conflicts.map((conflict) => {
              const courseNames = conflict.courses.map((c) => c.name).join(' · ');
              return (
                <li
                  key={conflict.isoDate ?? `day-${conflict.perpetualDay}`}
                  className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-amber-900"
                >
                  <span>
                    <strong className="tabular-nums font-semibold">
                      {conflict.isoDate
                        ? `${formatShortDateEs(conflict.isoDate)} (Día ${conflict.perpetualDay})`
                        : `Día ${conflict.perpetualDay}`}
                    </strong>
                    <span aria-hidden="true"> — </span>
                    <span>{courseNames}</span>
                  </span>

                  {canJumpToDate && conflict.isoDate && (
                    <button
                      type="button"
                      onClick={() => onJumpToDate(conflict.isoDate!)}
                      className="cursor-pointer rounded-[8px] bg-amber-900/[0.08] px-2.5 py-1 text-[11.5px] font-medium text-amber-950 transition-colors hover:bg-amber-900/[0.14] whitespace-nowrap"
                    >
                      Ir al día
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </motion.div>
  );
}
