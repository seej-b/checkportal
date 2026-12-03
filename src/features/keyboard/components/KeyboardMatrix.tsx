import { KEY_LAYOUT } from '../data/key-layout';
import { cn } from '@/shared/lib/cn';
import type { KeyVisualState } from '../types';

interface KeyboardMatrixProps {
  stateOf: (code: string) => KeyVisualState;
}

const STATE_STYLES: Record<KeyVisualState, string> = {
  untested: 'border-zinc-700 bg-zinc-900 text-zinc-400',
  pressed: 'border-sky-400 bg-sky-500 text-white shadow-[0_0_12px_rgba(56,189,248,0.6)]',
  tested: 'border-emerald-500/60 bg-emerald-900 text-emerald-200',
  stuck: 'border-rose-500 bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.6)]',
};

const STATE_LABEL: Record<KeyVisualState, string> = {
  untested: 'pendiente',
  pressed: 'presionada',
  tested: 'probada OK',
  stuck: 'pegada/fallo',
};

export function KeyboardMatrix({ stateOf }: KeyboardMatrixProps): JSX.Element {
  return (
    <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950 p-3" role="group" aria-label="Teclado virtual">
      {KEY_LAYOUT.map((row) => (
        <div key={row.id}>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">{row.label}</p>
          <div className="flex flex-wrap gap-1">
            {row.keys.map((k) => {
              const st = stateOf(k.code);
              return (
                <span
                  key={k.code}
                  title={`${k.label} (${k.code}) — ${STATE_LABEL[st]}`}
                  aria-label={`Tecla ${k.label}, ${STATE_LABEL[st]}`}
                  data-state={st}
                  data-code={k.code}
                  style={{ flex: `${k.width ?? 1} 1 0`, minWidth: 34 }}
                  className={cn(
                    'keyboard-key select-none rounded-md border px-1.5 py-2 text-center font-mono text-[11px] leading-tight',
                    STATE_STYLES[st],
                  )}
                >
                  {k.label}
                </span>
              );
            })}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-3 border-t border-zinc-800 pt-2 text-[11px] text-zinc-500">
        <span className="flex items-center gap-1.5"><i aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-zinc-700" /> Pendiente</span>
        <span className="flex items-center gap-1.5"><i aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> Presionada</span>
        <span className="flex items-center gap-1.5"><i aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-emerald-700" /> Probada OK</span>
        <span className="flex items-center gap-1.5"><i aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-rose-600" /> Pegada</span>
      </div>
    </div>
  );
}
