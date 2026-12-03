import { AlertTriangle, CheckCircle2, FilePlus2, Trash2, XCircle } from 'lucide-react';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';
import { cn } from '@/shared/lib/cn';
import type { EvaluationVerdict, MetricRow } from '@/shared/lib/evaluator';

interface DiagnosticSummaryCardProps {
  verdict: EvaluationVerdict;
  metrics: MetricRow[];
  showFinished: boolean;
  onAttachLog: () => void;
  onDispose?: () => void;
}

const ROW_BADGE: Record<MetricRow['status'], { verdict: 'pass' | 'warn' | 'fail' | 'idle'; label: string }> = {
  pass: { verdict: 'pass', label: 'PASS' },
  warn: { verdict: 'warn', label: 'WARN' },
  fail: { verdict: 'fail', label: 'FAIL' },
  info: { verdict: 'idle', label: 'INFO' },
};

export function DiagnosticSummaryCard({
  verdict,
  metrics,
  showFinished,
  onAttachLog,
  onDispose,
}: DiagnosticSummaryCardProps): JSX.Element {
  const header =
    verdict === 'pass'
      ? { verdict: 'pass' as const, label: 'APTO / SANO', Icon: CheckCircle2, iconClass: 'text-emerald-300' }
      : verdict === 'fail'
        ? { verdict: 'fail' as const, label: 'RECHAZADO / DEFECTUOSO', Icon: XCircle, iconClass: 'text-rose-300' }
        : { verdict: 'warn' as const, label: 'CON OBSERVACIONES', Icon: AlertTriangle, iconClass: 'text-amber-300' };

  return (
    <section aria-label="Veredicto de diagnóstico" className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="mb-3 flex items-center gap-3 border-b border-zinc-800 pb-3">
        <header.Icon size={28} aria-hidden="true" className={cn('shrink-0', header.iconClass)} />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Veredicto global</p>
          <StatusBadge verdict={header.verdict} label={header.label} />
        </div>
      </div>

      <div role="table" aria-label="Métricas desglosadas" className="overflow-hidden rounded-lg border border-zinc-800">
        <div role="row" className="grid grid-cols-[1fr_auto_auto] gap-2 bg-zinc-950 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          <span role="columnheader">Métrica / Prueba</span>
          <span role="columnheader" className="text-right">Medición</span>
          <span role="columnheader" className="w-14 text-right">Estado</span>
        </div>
        {metrics.map((m) => {
          const badge = ROW_BADGE[m.status];
          return (
            <div
              key={`${m.test}-${m.measurement}`}
              role="row"
              className="grid grid-cols-[1fr_auto_auto] items-center gap-2 border-t border-zinc-800 bg-zinc-900/50 px-3 py-2"
            >
              <span role="cell" className="text-xs text-zinc-200">{m.test}</span>
              <span role="cell" className="text-right font-mono text-[11px] text-zinc-400">{m.measurement}</span>
              <span role="cell" className="flex w-14 justify-end">
                <StatusBadge verdict={badge.verdict} label={badge.label} />
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onAttachLog}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-500 bg-sky-600 px-4 text-sm font-medium text-white hover:bg-sky-500"
        >
          <FilePlus2 size={15} aria-hidden="true" />
          Adjuntar reporte al Log
        </button>
        {onDispose !== undefined && verdict !== 'pass' && (
          <button
            type="button"
            onClick={onDispose}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-700 px-4 text-sm text-zinc-200 hover:bg-zinc-800"
          >
            <Trash2 size={15} aria-hidden="true" />
            Dar de baja en Snipe-IT
          </button>
        )}
      </div>

      {showFinished && (
        <p role="status" className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          Prueba finalizada - Conecte el siguiente dispositivo.
        </p>
      )}
    </section>
  );
}
