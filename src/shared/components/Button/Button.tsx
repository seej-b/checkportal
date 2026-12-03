import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  type?: 'button' | 'submit';
  disabled?: boolean;
  ariaLabel?: string;
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  type = 'button',
  disabled = false,
  ariaLabel,
}: ButtonProps): JSX.Element {
  const styles =
    variant === 'primary'
      ? 'bg-sky-600 hover:bg-sky-500 text-white border-sky-500'
      : variant === 'danger'
        ? 'bg-rose-600/20 hover:bg-rose-600/30 text-rose-200 border-rose-500/40'
        : 'bg-transparent hover:bg-zinc-800 text-zinc-200 border-zinc-700';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        styles,
      )}
    >
      {children}
    </button>
  );
}
