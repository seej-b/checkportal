import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Square } from 'lucide-react';
import { useVuMeter } from '../hooks/useVuMeter';
import { useLogger } from '@/shared/hooks/useLogger';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';
import type { MuteTestStatus } from '../types';

const MUTE_THRESHOLD = 2;
const MUTE_HOLD_MS = 1000;
const MUTE_WINDOW_MS = 12000;

export function VuMeter({
  onMuteResult,
  onPeak,
}: {
  onMuteResult?: (passed: boolean) => void;
  onPeak?: (peak: number) => void;
} = {}): JSX.Element {
  const { level, isActive, start, stop } = useVuMeter();
  const { log } = useLogger('mute-test');
  const [muteStatus, setMuteStatus] = useState<MuteTestStatus>('idle');
  const lowSinceRef = useRef<number | null>(null);
  const windowTimerRef = useRef<number | null>(null);
  const peakRef = useRef(0);
  const callbacksRef = useRef({ onMuteResult, onPeak });
  callbacksRef.current = { onMuteResult, onPeak };

  useEffect(() => {
    return () => {
      if (windowTimerRef.current !== null) window.clearTimeout(windowTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (level > peakRef.current) {
      peakRef.current = level;
      callbacksRef.current.onPeak?.(level);
    }
    if (muteStatus !== 'listening') {
      lowSinceRef.current = null;
      return;
    }
    if (level < MUTE_THRESHOLD) {
      if (lowSinceRef.current === null) lowSinceRef.current = Date.now();
      if (Date.now() - lowSinceRef.current >= MUTE_HOLD_MS) {
        setMuteStatus('pass');
        if (windowTimerRef.current !== null) window.clearTimeout(windowTimerRef.current);
        log('success', 'MUTE verificado: entrada <2% durante 1s. Botón físico OK.');
        callbacksRef.current.onMuteResult?.(true);
      }
    } else {
      lowSinceRef.current = null;
    }
  }, [level, muteStatus, log]);

  const beginMuteTest = async (): Promise<void> => {
    if (!isActive) await start();
    lowSinceRef.current = null;
    setMuteStatus('listening');
    log('info', 'Prueba MUTE: pulsa el botón físico MUTE de la diadema ahora.');
    if (windowTimerRef.current !== null) window.clearTimeout(windowTimerRef.current);
    windowTimerRef.current = window.setTimeout(() => {
      setMuteStatus((prev) => {
        if (prev === 'listening') {
          log('error', 'Prueba MUTE fallida: la entrada no bajó del 2%. Revisa botón o micrófono.');
          callbacksRef.current.onMuteResult?.(false);
          return 'fail';
        }
        return prev;
      });
    }, MUTE_WINDOW_MS);
  };

  const cancelMuteTest = (): void => {
    if (windowTimerRef.current !== null) window.clearTimeout(windowTimerRef.current);
    setMuteStatus('idle');
    log('info', 'Prueba MUTE cancelada.');
  };

  const badge =
    muteStatus === 'pass'
      ? { verdict: 'pass' as const, label: 'MUTE OK' }
      : muteStatus === 'fail'
        ? { verdict: 'fail' as const, label: 'MUTE falló' }
        : muteStatus === 'listening'
          ? { verdict: 'testing' as const, label: 'Escuchando…' }
          : level < MUTE_THRESHOLD && isActive
            ? { verdict: 'warn' as const, label: 'Silencio' }
            : { verdict: 'idle' as const, label: `${level}%` };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Mic size={16} aria-hidden="true" />
          Micrófono · Vúmetro
        </h3>
        <StatusBadge verdict={badge.verdict} label={badge.label} />
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={level}
        aria-label={`Nivel de micrófono ${level} por ciento`}
        className="h-4 overflow-hidden rounded-full bg-zinc-800"
      >
        <div className="vumeter-track h-full transition-[width]" style={{ width: `${level}%` }} />
      </div>
      <div className="mt-1 flex justify-between font-mono text-[11px] text-zinc-500">
        <span aria-live="polite">{level}%{level < MUTE_THRESHOLD && isActive ? ' · MUTE/-silencio' : ''}</span>
        <span>0 · 50 · 100</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {!isActive ? (
          <button
            type="button"
            onClick={() => void start()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-500 bg-sky-600 px-4 text-sm font-medium text-white hover:bg-sky-500"
          >
            <Mic size={15} aria-hidden="true" />
            Activar micrófono
          </button>
        ) : (
          <button
            type="button"
            onClick={stop}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-700 px-4 text-sm text-zinc-200 hover:bg-zinc-800"
          >
            <Square size={15} aria-hidden="true" />
            Detener
          </button>
        )}
        {muteStatus === 'listening' ? (
          <button
            type="button"
            onClick={cancelMuteTest}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/15 px-4 text-sm text-amber-200 hover:bg-amber-500/25"
          >
            <MicOff size={15} aria-hidden="true" />
            Cancelar MUTE
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void beginMuteTest()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-4 text-sm text-emerald-200 hover:bg-emerald-600/30"
          >
            <MicOff size={15} aria-hidden="true" />
            Probar botón MUTE
          </button>
        )}
      </div>
      {muteStatus === 'listening' && (
        <p role="status" className="mt-2 text-xs text-sky-300">
          Pulsa el MUTE físico ahora. Debe caer por debajo del 2% durante 1 segundo.
        </p>
      )}
    </div>
  );
}
