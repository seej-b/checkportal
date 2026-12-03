import { useRef, useState, type PointerEvent } from 'react';
import { GripVertical } from 'lucide-react';
import { useLogger } from '@/shared/hooks/useLogger';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';

type DragVerdict = 'idle' | 'dragging' | 'pass' | 'fail';

export function DragHoldTest({
  onOutcome,
}: {
  onOutcome?: (result: 'pass' | 'fail') => void;
} = {}): JSX.Element {
  const { log } = useLogger('mouse-drag');
  const [verdict, setVerdict] = useState<DragVerdict>('idle');
  const [progress, setProgress] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [drops, setDrops] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const progressOf = (clientX: number): number => {
    const el = trackRef.current;
    if (el === null) return 0;
    const r = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };

  const onDown = (e: PointerEvent<HTMLDivElement>): void => {
    draggingRef.current = true;
    setVerdict('dragging');
    setProgress(progressOf(e.clientX));
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: PointerEvent<HTMLDivElement>): void => {
    if (!draggingRef.current) return;
    setProgress(progressOf(e.clientX));
  };

  const onUp = (e: PointerEvent<HTMLDivElement>): void => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    const p = progressOf(e.clientX);
    setProgress(p);
    setAttempts((n) => n + 1);
    if (p >= 0.95) {
      setVerdict('pass');
      log('success', 'Drag & Hold OK: bloque llevado de A a B sin soltar.');
      onOutcome?.('pass');
    } else {
      setVerdict('fail');
      setDrops((n) => n + 1);
      log('error', `Drag & Hold FAIL: soltado al ${Math.round(p * 100)}% (micro-switch defectuoso).`);
      onOutcome?.('fail');
    }
  };

  const badge =
    verdict === 'pass'
      ? { verdict: 'pass' as const, label: 'Hold OK' }
      : verdict === 'fail'
        ? { verdict: 'fail' as const, label: 'Soltado antes' }
        : verdict === 'dragging'
          ? { verdict: 'testing' as const, label: `${Math.round(progress * 100)}%` }
          : { verdict: 'idle' as const, label: 'En espera' };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <GripVertical size={16} aria-hidden="true" />
          Arrastrar y mantener
        </h3>
        <StatusBadge verdict={badge.verdict} label={badge.label} />
      </div>
      <p className="text-xs text-zinc-400">
        Mantén clic sobre el bloque y arrástralo hasta <strong>B</strong> sin soltar. Si se cae antes: FAIL de switch.
      </p>
      <div
        ref={trackRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        className="relative mt-3 h-20 touch-none select-none overflow-hidden rounded-lg border border-zinc-700 bg-zinc-900"
        role="application"
        aria-label="Zona de arrastre de A a B"
      >
        <span className="absolute left-2 top-2 font-mono text-[11px] font-bold text-zinc-500">A</span>
        <span className="absolute right-2 top-2 font-mono text-[11px] font-bold text-zinc-500">B</span>
        <span className="absolute bottom-2 right-2 top-8 w-14 rounded border border-dashed border-emerald-500/60 bg-emerald-500/10" aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute top-1/2 h-12 w-12 -translate-y-1/2 rounded-lg border border-sky-400 bg-sky-500 text-white shadow"
          style={{ left: `calc(${(progress * 100).toFixed(1)}% - ${(progress * 48).toFixed(0)}px)` }}
        />
      </div>
      <p className="mt-1 text-[11px] text-zinc-500" aria-live="polite">
        Intentos: {attempts} · Caídas: {drops} · Progreso: {Math.round(progress * 100)}%
      </p>
    </div>
  );
}
