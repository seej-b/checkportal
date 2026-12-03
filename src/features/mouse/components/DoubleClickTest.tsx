import { useEffect, useState, type MouseEvent } from 'react';
import { Zap } from 'lucide-react';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';
import { DOUBLE_CLICK_THRESHOLD_MS } from '../types';

interface DoubleClickTestProps {
  lastIntervalMs: number | null;
  doubleClickFaults: number;
  lastFaultAt: string | null;
  attemptClick: (button: number, expected: number) => boolean;
}

export function DoubleClickTest({
  lastIntervalMs,
  doubleClickFaults,
  lastFaultAt,
  attemptClick,
}: DoubleClickTestProps): JSX.Element {
  const [history, setHistory] = useState<number[]>([]);

  useEffect(() => {
    if (lastIntervalMs !== null) setHistory((h) => [lastIntervalMs, ...h].slice(0, 8));
  }, [lastIntervalMs]);

  const onDown = (e: MouseEvent<HTMLButtonElement>): void => {
    e.preventDefault();
    attemptClick(e.button, 0);
  };

  const badge =
    lastIntervalMs === null
      ? { verdict: 'idle' as const, label: 'Sin datos' }
      : lastIntervalMs < DOUBLE_CLICK_THRESHOLD_MS
        ? { verdict: 'fail' as const, label: `FAIL ${lastIntervalMs} ms` }
        : { verdict: 'pass' as const, label: `${lastIntervalMs} ms` };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Zap size={16} aria-hidden="true" />
          Doble clic accidental
        </h3>
        <StatusBadge verdict={badge.verdict} label={badge.label} />
      </div>
      <p className="text-xs text-zinc-400">
        Haz <strong>un solo clic físico</strong> cada vez. Si el intervalo &lt; {DOUBLE_CLICK_THRESHOLD_MS} ms: el switch
        rebota (FAIL).
      </p>
      <button
        type="button"
        onMouseDown={onDown}
        className="mt-3 min-h-[64px] w-full rounded-lg border border-zinc-700 bg-zinc-900 text-sm text-zinc-100 hover:bg-zinc-800"
      >
        Clic aquí (botón izquierdo)
      </button>
      <div className="mt-2 flex justify-between text-[11px] text-zinc-500">
        <span aria-live="polite">
          Último intervalo: {lastIntervalMs === null ? '—' : `${lastIntervalMs} ms`}
        </span>
        <span>
          Fallos: <span className="text-rose-300">{doubleClickFaults}</span>
          {lastFaultAt !== null && ` · ${lastFaultAt}`}
        </span>
      </div>
      {history.length > 0 && (
        <ol aria-label="Historial de intervalos" className="mt-2 flex flex-wrap gap-1.5">
          {history.map((ms, i) => (
            <li
              key={`${ms}-${i}`}
              className={
                ms < DOUBLE_CLICK_THRESHOLD_MS
                  ? 'rounded border border-rose-500/50 bg-rose-500/15 px-2 py-0.5 font-mono text-[11px] text-rose-200'
                  : 'rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-300'
              }
            >
              {ms} ms
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
