import { RotateCcw } from 'lucide-react';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';
import type { Verdict } from '@/shared/types/common';

interface RolloverStatsProps {
  testedCount: number;
  pendingCount: number;
  totalKeys: number;
  rolloverCurrent: number;
  rolloverMax: number;
  stuck: readonly string[];
  cableEvents: number;
  lastCableAt: string | null;
  onReset: () => void;
}

export function RolloverStats({
  testedCount,
  pendingCount,
  totalKeys,
  rolloverCurrent,
  rolloverMax,
  stuck,
  cableEvents,
  lastCableAt,
  onReset,
}: RolloverStatsProps): JSX.Element {
  const verdict: Verdict = stuck.length > 0 ? 'fail' : cableEvents > 0 ? 'warn' : testedCount === 0 ? 'idle' : 'pass';
  const label =
    stuck.length > 0
      ? `${stuck.length} pegada(s)`
      : cableEvents > 0
        ? 'Intermitente'
        : testedCount === 0
          ? 'Sin probar'
          : `${testedCount}/${totalKeys}`;

  const pct = totalKeys === 0 ? 0 : Math.round((testedCount / totalKeys) * 100);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-100">Métricas en tiempo real</h3>
        <StatusBadge verdict={verdict} label={label} />
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={`Cobertura ${testedCount} de ${totalKeys} teclas`}
        className="h-2 overflow-hidden rounded-full bg-zinc-800"
      >
        <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-zinc-500" aria-live="polite">
        {testedCount} probadas · {pendingCount} pendientes · {pct}%
      </p>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
          <dt className="text-[10px] uppercase tracking-wider text-zinc-500">N-Key actual</dt>
          <dd className="font-mono text-xl font-bold text-sky-300" aria-live="polite">{rolloverCurrent}</dd>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
          <dt className="text-[10px] uppercase tracking-wider text-zinc-500">N-Key máximo</dt>
          <dd className="font-mono text-xl font-bold text-zinc-100">{rolloverMax}</dd>
        </div>
      </dl>

      <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 text-xs">
        {stuck.length === 0 ? (
          <p className="text-zinc-400">Sin teclas pegadas. Mantén una tecla 5 s o genera repetición para probar la alerta.</p>
        ) : (
          <div role="alert">
            <p className="font-semibold text-rose-300">Pegadas: {stuck.length}</p>
            <p className="mt-1 break-words font-mono text-[11px] text-rose-200">{stuck.join(', ')}</p>
          </div>
        )}
      </div>

      <p className="mt-2 text-[11px] text-zinc-500" aria-live="polite">
        Cable: {cableEvents === 0 ? 'sin cortes' : `${cableEvents} evento(s)`}
        {lastCableAt !== null && ` · último ${lastCableAt}`}
      </p>

      <button
        type="button"
        onClick={onReset}
        className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-700 px-4 text-sm text-zinc-200 hover:bg-zinc-800"
      >
        <RotateCcw size={15} aria-hidden="true" />
        Reiniciar prueba
      </button>
    </div>
  );
}
