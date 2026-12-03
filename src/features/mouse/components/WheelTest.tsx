import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Mouse } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

interface WheelTestProps {
  wheelUp: number;
  wheelDown: number;
  lastWheelDelta: number | null;
  registerWheel: (deltaY: number) => void;
}

type WheelDir = 'up' | 'down' | null;

export function WheelTest({ wheelUp, wheelDown, lastWheelDelta, registerWheel }: WheelTestProps): JSX.Element {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const [lastDir, setLastDir] = useState<WheelDir>(null);
  const [tick, setTick] = useState(0);

  // Listener nativo NO pasivo: React registra onWheel como pasivo y no puede
  // frenar el scroll. Aquí se bloquea la página solo dentro del recuadro.
  useEffect(() => {
    const el = zoneRef.current;
    if (el === null) return;
    const onWheelNative = (e: WheelEvent): void => {
      e.preventDefault();
      e.stopPropagation();
      registerWheel(e.deltaY);
      setLastDir(e.deltaY < 0 ? 'up' : 'down');
      setTick((t) => t + 1);
    };
    el.addEventListener('wheel', onWheelNative, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheelNative);
    };
  }, [registerWheel]);

  const total = wheelUp + wheelDown;
  const upPct = total === 0 ? 50 : Math.round((wheelUp / total) * 100);
  const speed = lastWheelDelta === null ? 0 : Math.min(100, Math.round((Math.abs(lastWheelDelta) / 120) * 100));

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold text-zinc-100">
        <Mouse size={16} aria-hidden="true" />
        Rueda de scroll
      </h3>
      <p className="text-xs text-zinc-400">
        Posiciona el cursor aquí y gira la rueda. La página no se moverá durante la prueba.
      </p>
      <div
        ref={zoneRef}
        className="mt-3 flex min-h-[160px] items-center justify-center gap-10 rounded-xl border-2 border-dashed border-sky-500/50 bg-zinc-900 p-6"
        role="application"
        aria-label={`Zona de rueda. Arriba ${wheelUp}, abajo ${wheelDown}`}
      >
        <span className="flex flex-col items-center gap-1">
          <ArrowUp
            key={lastDir === 'up' ? `up-${tick}` : 'up-idle'}
            size={32}
            aria-hidden="true"
            className={cn(
              lastDir === 'up'
                ? 'animate-pulse text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.9)]'
                : 'text-zinc-600',
            )}
          />
          <span className="text-sm text-zinc-200">
            UP · <strong className="font-mono" aria-live="polite">{wheelUp}</strong>
          </span>
        </span>
        <span className="flex flex-col items-center gap-1">
          <ArrowDown
            key={lastDir === 'down' ? `down-${tick}` : 'down-idle'}
            size={32}
            aria-hidden="true"
            className={cn(
              lastDir === 'down'
                ? 'animate-pulse text-sky-300 drop-shadow-[0_0_10px_rgba(56,189,248,0.9)]'
                : 'text-zinc-600',
            )}
          />
          <span className="text-sm text-zinc-200">
            DOWN · <strong className="font-mono" aria-live="polite">{wheelDown}</strong>
          </span>
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={upPct}
        aria-label="Balance arriba-abajo"
        className="mt-2 flex h-2 overflow-hidden rounded-full bg-zinc-800"
      >
        <div className="h-full bg-sky-500" style={{ width: `${upPct}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-zinc-500" aria-live="polite">
        Último delta: {lastWheelDelta === null ? '—' : Math.round(lastWheelDelta)} · Velocidad: {speed}%
      </p>
    </div>
  );
}
