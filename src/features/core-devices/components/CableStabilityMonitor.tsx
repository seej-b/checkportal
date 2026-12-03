import { useEffect, useRef, useState } from 'react';
import { Cable, Play, Square } from 'lucide-react';
import { useLogger } from '@/shared/hooks/useLogger';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';
import type { CableMonitorStatus } from '../types';

interface CableStabilityMonitorProps {
  durationSec?: number;
  onFinish?: (disconnects: number) => void;
}

const DEFAULT_DURATION = 15;

interface InventorySnapshot {
  audio: number;
  video: number;
  hid: number;
  usb: number;
}

async function snapshotInventory(): Promise<InventorySnapshot> {
  const snap: InventorySnapshot = { audio: 0, video: 0, hid: 0, usb: 0 };
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    snap.audio = devices.filter((d) => d.kind === 'audioinput' || d.kind === 'audiooutput').length;
    snap.video = devices.filter((d) => d.kind === 'videoinput').length;
  } catch {
    // enumerate no disponible: se conserva 0
  }
  try {
    const nav = navigator as unknown as {
      hid?: { getDevices: () => Promise<unknown[]> };
      usb?: { getDevices: () => Promise<unknown[]> };
    };
    if (nav.hid !== undefined) snap.hid = (await nav.hid.getDevices()).length;
    if (nav.usb !== undefined) snap.usb = (await nav.usb.getDevices()).length;
  } catch {
    // HID/USB no autorizados: se conserva 0
  }
  return snap;
}

function changedCategories(before: InventorySnapshot, after: InventorySnapshot): string[] {
  const out: string[] = [];
  if (before.audio !== after.audio) out.push('AUDIO');
  if (before.video !== after.video) out.push('VIDEO');
  if (before.hid !== after.hid) out.push('HID');
  if (before.usb !== after.usb) out.push('USB');
  return out;
}

export function CableStabilityMonitor({
  durationSec = DEFAULT_DURATION,
  onFinish,
}: CableStabilityMonitorProps): JSX.Element {
  const { log } = useLogger('cable-monitor');
  const [status, setStatus] = useState<CableMonitorStatus>('idle');
  const [disconnects, setDisconnects] = useState(0);
  const [remaining, setRemaining] = useState(durationSec);
  const timerRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const statusRef = useRef<CableMonitorStatus>('idle');
  statusRef.current = status;

  const clearTimers = (): void => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const finish = (drops: number): void => {
    clearTimers();
    if (drops === 0) {
      setStatus('stable');
      log('success', 'Cable estable: 0 micro-desconexiones en la ventana de monitoreo.');
    } else {
      setStatus('unstable');
      log('error', `FALSO CONTACTO: ${drops} micro-desconexión(es) detectada(s). Reemplazar cable/periférico.`);
    }
    onFinish?.(drops);
  };

  const start = (): void => {
    if (status === 'monitoring') return;
    if (navigator.mediaDevices === undefined) {
      log('error', 'MediaDevices no disponible para monitorear cable.');
      return;
    }
    clearTimers();
    setDisconnects(0);
    setRemaining(durationSec);
    setStatus('monitoring');

    void (async () => {
      const baseline = await snapshotInventory();
      if (statusRef.current !== 'monitoring') return;
      log(
        'info',
        `Monitoreo global iniciado (${durationSec}s, base AUDIO:${baseline.audio} VIDEO:${baseline.video} HID:${baseline.hid} USB:${baseline.usb}). Mueve el cable del dispositivo a probar.`,
      );

      let drops = 0;
      let last = baseline;
      const onChange = (): void => {
        if (statusRef.current !== 'monitoring') return;
        drops += 1;
        setDisconnects(drops);
        void snapshotInventory().then((now) => {
          const cats = changedCategories(last, now);
          last = now;
          if (cats.length > 0) {
            log(
              'error',
              `Falso contacto detectado en dispositivo de ${cats.join('/')} (corte #${drops}). Revisa cable/conector.`,
            );
          } else {
            log('error', `Micro-desconexión #${drops} sin variación de conteo (intermitencia breve). Revisa cable.`);
          }
        });
      };

      const nav = navigator as unknown as {
        hid?: { addEventListener: (t: string, f: () => void) => void; removeEventListener: (t: string, f: () => void) => void };
        usb?: { addEventListener: (t: string, f: () => void) => void; removeEventListener: (t: string, f: () => void) => void };
      };
      navigator.mediaDevices.addEventListener('devicechange', onChange);
      nav.hid?.addEventListener('connect', onChange);
      nav.hid?.addEventListener('disconnect', onChange);
      nav.usb?.addEventListener('connect', onChange);
      nav.usb?.addEventListener('disconnect', onChange);

      tickRef.current = window.setInterval(() => {
        setRemaining((r) => (r <= 1 ? 0 : r - 1));
      }, 1000);

      timerRef.current = window.setTimeout(() => {
        navigator.mediaDevices.removeEventListener('devicechange', onChange);
        nav.hid?.removeEventListener('connect', onChange);
        nav.hid?.removeEventListener('disconnect', onChange);
        nav.usb?.removeEventListener('connect', onChange);
        nav.usb?.removeEventListener('disconnect', onChange);
        finish(drops);
      }, durationSec * 1000);
    })();
  };

  const cancel = (): void => {
    clearTimers();
    setStatus('idle');
    setRemaining(durationSec);
    log('info', 'Monitoreo de cable cancelado por el técnico.');
  };

  const progress = status === 'monitoring' ? 1 - remaining / durationSec : status === 'idle' ? 0 : 1;
  const badge =
    status === 'monitoring'
      ? { verdict: 'testing' as const, label: `Monitoreando… ${remaining}s` }
      : status === 'stable'
        ? { verdict: 'pass' as const, label: 'Cable estable' }
        : status === 'unstable'
          ? { verdict: 'fail' as const, label: `${disconnects} corte(s)` }
          : { verdict: 'idle' as const, label: 'En espera' };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Cable size={16} aria-hidden="true" />
          Estabilidad de Cable USB / Audio (Monitoreo Global)
        </h3>
        <StatusBadge verdict={badge.verdict} label={badge.label} />
      </div>
      <p className="text-xs text-zinc-400">
        Este monitor detecta falsos contactos o micro-desconexiones en <strong>cualquier periférico conectado</strong>{' '}
        (Diadema, Teclado, Ratón o Webcam). Presiona <strong>Monitorear</strong> y sacude o mueve el cable del
        dispositivo que deseas probar ({durationSec}s).
      </p>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        aria-label="Progreso del monitoreo"
        className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800"
      >
        <div
          className={
            status === 'unstable' ? 'h-full bg-rose-500' : status === 'stable' ? 'h-full bg-emerald-500' : 'h-full bg-sky-500'
          }
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>

      <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
        <span aria-live="polite">
          {status === 'monitoring'
            ? `Quedan ${remaining}s · cortes: ${disconnects}`
            : status === 'idle'
              ? 'Listo para iniciar'
              : `Finalizado · cortes: ${disconnects}`}
        </span>
        <span>{durationSec}s</span>
      </div>

      <div className="mt-3 flex gap-2">
        {status === 'monitoring' ? (
          <button
            type="button"
            onClick={cancel}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-600/20 px-4 text-sm text-rose-200 hover:bg-rose-600/30"
          >
            <Square size={15} aria-hidden="true" />
            Detener
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-500 bg-sky-600 px-4 text-sm font-medium text-white hover:bg-sky-500"
          >
            <Play size={15} aria-hidden="true" />
            Monitorear cable
          </button>
        )}
      </div>
    </div>
  );
}
