import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Cloud,
  CloudOff,
  Copy,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  RefreshCw,
  Unlink,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  formatSyncCode,
  getTurnstileSiteKey,
  isValidSyncCode,
  maskSyncCode,
  normalizeSyncCode,
  summarizeSyncState,
  type SyncSnapshot,
} from '../utils/syncClient';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action?: string;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'compact' | 'flexible';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let turnstileScriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('No se pudo cargar Turnstile')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      turnstileScriptPromise = null;
      reject(new Error('No se pudo cargar la verificación anti-bot.'));
    };
    document.head.appendChild(script);
  });

  return turnstileScriptPromise;
}

interface SyncModalProps {
  syncCode: string | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: number | null;
  isConfigured: boolean;
  onCreateCode: (turnstileToken?: string) => Promise<void>;
  onLookupCode: (code: string) => Promise<SyncSnapshot>;
  onLinkSnapshot: (snapshot: SyncSnapshot, strategy: 'replace' | 'merge') => Promise<void>;
  onSyncNow: () => Promise<void>;
  onUnlink: () => void;
  onClose: () => void;
}

function formatLastSyncedTime(timestamp: number | null): string | null {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  return date.toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit' });
}

export function SyncModal({
  syncCode,
  syncStatus,
  syncError,
  lastSyncedAt,
  isConfigured,
  onCreateCode,
  onLookupCode,
  onLinkSnapshot,
  onSyncNow,
  onUnlink,
  onClose,
}: SyncModalProps) {
  const [codeInput, setCodeInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [pendingSnapshot, setPendingSnapshot] = useState<SyncSnapshot | null>(null);
  const [copied, setCopied] = useState(false);
  const [showCode, setShowCode] = useState(false);

  const turnstileSiteKey = getTurnstileSiteKey();
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (syncCode || !isConfigured || !turnstileSiteKey) {
      setTurnstileToken(null);
      return;
    }

    let cancelled = false;

    void loadTurnstileScript()
      .then(() => {
        if (cancelled || !turnstileContainerRef.current || !window.turnstile) return;
        const widgetId = window.turnstile.render(turnstileContainerRef.current, {
          sitekey: turnstileSiteKey,
          action: 'create_sync',
          theme: 'auto',
          size: 'flexible',
          callback: (token: string) => {
            if (!cancelled) {
              setTurnstileToken(token);
              setLocalError(null);
            }
          },
          'expired-callback': () => {
            if (!cancelled) {
              setTurnstileToken(null);
              if (turnstileWidgetIdRef.current && window.turnstile) {
                window.turnstile.reset(turnstileWidgetIdRef.current);
              }
            }
          },
          'error-callback': () => {
            if (!cancelled) {
              setTurnstileToken(null);
              setLocalError('No se pudo completar la verificación de seguridad. Intentá de nuevo.');
            }
          },
        });
        turnstileWidgetIdRef.current = widgetId;
      })
      .catch(() => {
        if (!cancelled) {
          setLocalError('No se pudo cargar la verificación de seguridad.');
        }
      });

    return () => {
      cancelled = true;
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [syncCode, isConfigured, turnstileSiteKey]);

  const handleCopyCode = async () => {
    if (!syncCode) return;
    try {
      await navigator.clipboard.writeText(formatSyncCode(syncCode));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored in restricted clipboard environments
    }
  };

  const handleCreate = async () => {
    if (turnstileSiteKey && !turnstileToken) {
      setLocalError('Esperá un instante a que se complete la verificación de seguridad.');
      return;
    }
    setLocalError(null);
    setIsCreating(true);
    try {
      await onCreateCode(turnstileToken ?? undefined);
      setShowCode(true);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'No se pudo generar el código.');
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        setTurnstileToken(null);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeSyncCode(codeInput);
    if (!isValidSyncCode(normalized)) {
      setLocalError('Ingresá un código válido de 6 u 8 caracteres (ej. K7M9-P2QR).');
      return;
    }

    setLocalError(null);
    setPendingSnapshot(null);
    setIsLookingUp(true);
    try {
      const snapshot = await onLookupCode(normalized);
      setPendingSnapshot(snapshot);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'No se pudo consultar ese código.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleConfirmLink = async (strategy: 'replace' | 'merge') => {
    if (!pendingSnapshot) return;
    setLocalError(null);
    setIsApplying(true);
    try {
      await onLinkSnapshot(pendingSnapshot, strategy);
      setPendingSnapshot(null);
      setCodeInput('');
      setShowCode(false);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'No se pudo vincular el dispositivo.');
    } finally {
      setIsApplying(false);
    }
  };

  const pendingSummary = pendingSnapshot ? summarizeSyncState(pendingSnapshot.payload) : null;
  const lastSyncedLabel = formatLastSyncedTime(lastSyncedAt);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sincronización entre navegadores"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/30 backdrop-blur-[3px] dark:bg-black/60"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 6 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[430px] overflow-hidden rounded-[22px] border border-black/[0.08] bg-white/95 shadow-[0_24px_64px_rgba(0,0,0,0.2)] backdrop-blur-xl dark:border-white/[0.12] dark:bg-[#1C1C1E]/95 dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-black/[0.05] px-5 py-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#0071E3]/10 text-[#0071E3] dark:bg-[#0A84FF]/15 dark:text-[#409CFF]">
              {isConfigured ? (
                <Cloud className="h-4.5 w-4.5" strokeWidth={2.1} />
              ) : (
                <CloudOff className="h-4.5 w-4.5" strokeWidth={2.1} />
              )}
            </div>
            <div>
              <h2 className="font-[var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                Sincronizar dispositivos
              </h2>
              <p className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6]">
                {syncCode
                  ? 'Sincronización automática activa'
                  : 'Mantené tu calendario igual en la compu y el celular'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar sincronización"
            className="cursor-pointer flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-[#6E6E73] transition-colors hover:bg-black/[0.1] hover:text-[#1D1D1F] dark:bg-white/[0.08] dark:text-[#A1A1A6] dark:hover:bg-white/[0.15] dark:hover:text-[#F5F5F7]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 py-4">
          {!isConfigured && (
            <div className="flex items-start gap-2.5 rounded-[13px] border border-amber-300/70 bg-amber-50/90 px-3.5 py-3 text-[12.5px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/[0.12] dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-semibold">Falta configurar el Worker de Cloudflare</p>
                <p className="mt-0.5 leading-relaxed opacity-90">
                  Desplegá la carpeta <code className="font-mono text-[11.5px]">worker/</code> y
                  definí la variable <code className="font-mono text-[11.5px]">VITE_SYNC_API_URL</code>{' '}
                  para activar la sincronización en la nube.
                </p>
              </div>
            </div>
          )}

          {syncCode ? (
            /* Linked state */
            <div className="space-y-4">
              <div className="rounded-[16px] border border-black/[0.07] bg-[#F5F5F7]/75 p-4 text-center dark:border-white/[0.08] dark:bg-white/[0.04]">
                <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-[#86868B] dark:text-[#8E8E93]">
                  Tu código de sincronización
                </p>
                <div className="mt-1.5 flex items-center justify-center gap-2">
                  <p className="font-mono text-[26px] font-bold tracking-[0.14em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {showCode ? formatSyncCode(syncCode) : maskSyncCode(syncCode)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCode((prev) => !prev)}
                    aria-label={showCode ? 'Ocultar código' : 'Mostrar código'}
                    title={showCode ? 'Ocultar código' : 'Mostrar código'}
                    className="cursor-pointer flex h-8 w-8 items-center justify-center rounded-full text-[#6E6E73] transition-colors hover:bg-black/[0.06] hover:text-[#1D1D1F] dark:text-[#A1A1A6] dark:hover:bg-white/[0.1] dark:hover:text-[#F5F5F7]"
                  >
                    {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="cursor-pointer inline-flex items-center gap-1.5 rounded-[9px] bg-[#0071E3] px-3.5 py-1.5 text-[12.5px] font-medium text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)] transition-all hover:bg-[#0066CC] active:scale-[0.98] dark:bg-[#0A84FF] dark:hover:bg-[#0071E3]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copiar código
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void onSyncNow()}
                    disabled={syncStatus === 'syncing' || !isConfigured}
                    className="cursor-pointer inline-flex items-center gap-1.5 rounded-[9px] border border-black/[0.08] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.04] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.1] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                    />
                    Sincronizar
                  </button>
                </div>

                <p className="mt-3 text-[11.5px] text-[#6E6E73] dark:text-[#A1A1A6]">
                  {syncStatus === 'syncing'
                    ? 'Sincronizando cambios...'
                    : syncStatus === 'error'
                      ? syncError ?? 'No se pudo conectar con la nube'
                      : lastSyncedLabel
                        ? `Última sincronización a las ${lastSyncedLabel}`
                        : 'Ingresá este código en tu otro dispositivo para vincularlo.'}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-black/[0.05] pt-3 dark:border-white/[0.07]">
                <p className="text-[11.5px] leading-snug text-[#86868B] dark:text-[#8E8E93]">
                  Al desvincular, tus datos locales en este navegador se conservan.
                </p>
                <button
                  type="button"
                  onClick={onUnlink}
                  className="cursor-pointer inline-flex shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 py-1.5 text-[12px] font-medium text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  Desvincular
                </button>
              </div>
            </div>
          ) : (
            /* Unlinked state */
            <div className="space-y-4">
              {/* Create new code */}
              <div className="rounded-[15px] border border-black/[0.06] bg-[#F5F5F7]/70 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.04]">
                <p className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Generar un código nuevo
                </p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#6E6E73] dark:text-[#A1A1A6]">
                  Creá un código de 8 caracteres con tus materias y fechas actuales para vincular
                  otro navegador.
                </p>
                {turnstileSiteKey && (
                  <div ref={turnstileContainerRef} className="mt-3 min-h-[65px]" />
                )}
                <button
                  type="button"
                  onClick={() => void handleCreate()}
                  disabled={!isConfigured || isCreating || (Boolean(turnstileSiteKey) && !turnstileToken)}
                  className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#0071E3] px-4 py-2 text-[13px] font-medium text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)] transition-all hover:bg-[#0066CC] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#0A84FF] dark:hover:bg-[#0071E3]"
                >
                  {isCreating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Link2 className="h-4 w-4" />
                  )}
                  {isCreating ? 'Generando código...' : 'Generar código'}
                </button>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-3 text-[11.5px] text-[#86868B] dark:text-[#8E8E93]">
                <span className="h-px flex-1 bg-black/[0.06] dark:bg-white/[0.08]" />
                <span>o vinculá uno existente</span>
                <span className="h-px flex-1 bg-black/[0.06] dark:bg-white/[0.08]" />
              </div>

              {/* Lookup existing code */}
              <form onSubmit={handleLookupSubmit} className="space-y-2.5">
                <label
                  htmlFor="sync-code-input"
                  className="block text-[12px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]"
                >
                  Código de otro dispositivo
                </label>
                <div className="flex gap-2">
                  <input
                    id="sync-code-input"
                    type="text"
                    value={codeInput}
                    onChange={(e) => {
                      const clean = normalizeSyncCode(e.target.value).slice(0, 8);
                      setCodeInput(formatSyncCode(clean));
                      setLocalError(null);
                      setPendingSnapshot(null);
                    }}
                    placeholder="K7M9-P2QR"
                    maxLength={9}
                    autoComplete="off"
                    spellCheck={false}
                    className="h-9.5 min-w-0 flex-1 rounded-[10px] border border-black/[0.1] bg-[#F5F5F7]/70 px-3 font-mono text-[15px] font-semibold tracking-[0.12em] text-[#1D1D1F] uppercase placeholder:font-normal placeholder:tracking-[0.08em] placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15 dark:border-white/[0.12] dark:bg-[#2C2C2E]/70 dark:text-[#F5F5F7] dark:placeholder:text-[#8E8E93] dark:focus:border-[#0A84FF] dark:focus:bg-[#1C1C1E] dark:focus:ring-[#0A84FF]/20"
                  />
                  <button
                    type="submit"
                    disabled={!isConfigured || isLookingUp || !isValidSyncCode(codeInput)}
                    className="cursor-pointer inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-[#1D1D1F] px-4 text-[13px] font-medium text-white transition-all hover:bg-black/85 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#F5F5F7] dark:text-[#1D1D1F] dark:hover:bg-white/90"
                  >
                    {isLookingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buscar'}
                  </button>
                </div>
              </form>

              {/* Preview found snapshot before applying */}
              {pendingSnapshot && pendingSummary && (
                <div className="space-y-3 rounded-[14px] border border-[#0071E3]/25 bg-[#0071E3]/[0.05] p-3.5 dark:border-[#0A84FF]/35 dark:bg-[#0A84FF]/10">
                  <div>
                    <p className="text-[12.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      Código {formatSyncCode(pendingSnapshot.code)} encontrado
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#515154] dark:text-[#AEAEB2]">
                      {pendingSummary.totalCourses}{' '}
                      {pendingSummary.totalCourses === 1 ? 'materia' : 'materias'} ·{' '}
                      {pendingSummary.activePeriodsCount}{' '}
                      {pendingSummary.activePeriodsCount === 1
                        ? 'período con fecha'
                        : 'períodos con fecha'}
                      {pendingSummary.customEvaluationsCount > 0 && (
                        <>
                          {' · '}
                          {pendingSummary.customEvaluationsCount}{' '}
                          {pendingSummary.customEvaluationsCount === 1
                            ? 'fecha agregada'
                            : 'fechas agregadas'}
                        </>
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isApplying}
                      onClick={() => void handleConfirmLink('replace')}
                      className="cursor-pointer rounded-[9px] bg-[#0071E3] px-3 py-2 text-[12px] font-semibold text-white transition-all hover:bg-[#0066CC] disabled:opacity-50 dark:bg-[#0A84FF] dark:hover:bg-[#0071E3]"
                    >
                      Reemplazar datos
                    </button>
                    <button
                      type="button"
                      disabled={isApplying}
                      onClick={() => void handleConfirmLink('merge')}
                      className="cursor-pointer rounded-[9px] border border-black/[0.1] bg-white px-3 py-2 text-[12px] font-semibold text-[#1D1D1F] transition-colors hover:bg-black/[0.04] disabled:opacity-50 dark:border-white/[0.14] dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
                    >
                      Combinar
                    </button>
                  </div>
                </div>
              )}

              {localError && (
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-rose-600 dark:text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{localError}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
