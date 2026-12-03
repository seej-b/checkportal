import type { ReactNode } from 'react';
import { StatusBadge } from '../Badge/StatusBadge';
import type { Verdict } from '../../types/common';

interface TestCardProps {
  title: string;
  description: string;
  verdict: Verdict;
  verdictLabel: string;
  children: ReactNode;
  onReset?: () => void;
}

export function TestCard({
  title,
  description,
  verdict,
  verdictLabel,
  children,
  onReset,
}: TestCardProps): JSX.Element {
  return (
    <section aria-label={title} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 shadow-sm">
      <header className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
          <p className="mt-0.5 text-xs text-zinc-400">{description}</p>
        </div>
        <StatusBadge verdict={verdict} label={verdictLabel} />
      </header>
      <div className="mt-3">{children}</div>
      {onReset !== undefined && (
        <button
          type="button"
          onClick={onReset}
          className="mt-3 rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800"
        >
          Reiniciar prueba
        </button>
      )}
    </section>
  );
}
