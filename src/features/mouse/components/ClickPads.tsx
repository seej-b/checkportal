import type { MouseEvent } from 'react';
import { MousePointerClick } from 'lucide-react';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';
import { cn } from '@/shared/lib/cn';
import { MOUSE_BUTTON_LABEL, type MouseButtonId, type MouseCounts } from '../types';

interface ClickPadsProps {
  counts: MouseCounts;
  tested: ReadonlySet<MouseButtonId>;
  attemptClick: (button: number, expected: number) => boolean;
}

const PADS: Array<{ id: MouseButtonId; button: number; hint: string }> = [
  { id: 'left', button: 0, hint: 'Clic izquierdo' },
  { id: 'middle', button: 1, hint: 'Clic central / rueda' },
  { id: 'right', button: 2, hint: 'Clic derecho (menú bloqueado aquí)' },
  { id: 'm4', button: 3, hint: 'Lateral M4 (atrás)' },
  { id: 'm5', button: 4, hint: 'Lateral M5 (adelante)' },
];

export function ClickPads({ counts, tested, attemptClick }: ClickPadsProps): JSX.Element {
  const total = PADS.filter((p) => tested.has(p.id)).length;

  const onDown = (expected: number) => (e: MouseEvent<HTMLButtonElement>): void => {
    e.preventDefault();
    attemptClick(e.button, expected);
  };
  const onContext = (e: MouseEvent): void => {
    // Previene el menú de Windows solo dentro de las zonas de prueba.
    e.preventDefault();
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <MousePointerClick size={16} aria-hidden="true" />
          Botones · 5 switches
        </h3>
        <StatusBadge verdict={total === 5 ? 'pass' : total === 0 ? 'idle' : 'testing'} label={`${total}/5`} />
      </div>
      <p className="mb-2 text-[11px] text-zinc-500">
        Cada casilla solo acepta su botón físico (B0–B4); un botón equivocado avisa en el Log sin marcar.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" onContextMenu={onContext}>
        {PADS.map(({ id, button, hint }) => {
          const ok = tested.has(id);
          return (
            <button
              key={id}
              type="button"
              title={hint}
              aria-label={`${MOUSE_BUTTON_LABEL[id]}: ${counts[id]} clics${ok ? ', probado OK' : ''}`}
              onMouseDown={onDown(button)}
              onContextMenu={onContext}
              className={cn(
                'flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-lg border px-2 text-center',
                ok
                  ? 'border-emerald-500/60 bg-emerald-900 text-emerald-200'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800',
              )}
            >
              <span className="text-xs font-semibold">{MOUSE_BUTTON_LABEL[id]}</span>
              <span className="font-mono text-lg font-bold" aria-live="polite">{counts[id]}</span>
            </button>
          );
        })}
        <div className="flex min-h-[64px] flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 px-2 text-center">
          <span className="text-[11px] text-zinc-500">M4/M5 solo en ratones con laterales</span>
        </div>
      </div>
    </div>
  );
}
