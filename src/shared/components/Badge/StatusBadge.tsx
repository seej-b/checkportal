import { VERDICT_STYLES } from '../../constants/colors';
import { cn } from '../../lib/cn';
import type { Verdict } from '../../types/common';

interface StatusBadgeProps {
  verdict: Verdict;
  label: string;
}

export function StatusBadge({ verdict, label }: StatusBadgeProps): JSX.Element {
  return (
    <span
      role="status"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold',
        VERDICT_STYLES[verdict],
      )}
    >
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-current" />
      {label}
    </span>
  );
}
