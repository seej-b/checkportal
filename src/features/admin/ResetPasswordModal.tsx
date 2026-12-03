import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { ManagedUser } from './api';

interface Props {
  user: ManagedUser;
  busy: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (password: string) => Promise<void>;
}

export function ResetPasswordModal({ user, busy, serverError, onClose, onSubmit }: Props): JSX.Element {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [visible, setVisible] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const longEnough = password.length >= 8;
  const matches = password !== '' && password === confirm;
  const canSubmit = longEnough && matches && !busy;

  async function handleSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!longEnough) {
      setLocalError('La contraseña requiere mínimo 8 caracteres.');
      return;
    }
    if (!matches) {
      setLocalError('Las contraseñas no coinciden.');
      return;
    }
    setLocalError(null);
    await onSubmit(password);
  }

  const error = localError ?? serverError;
  const inputType = visible ? 'text' : 'password';

  return (
    <div role="dialog" aria-modal="true" aria-label={`Restablecer contraseña de ${user.username}`} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
      >
        <h2 className="mb-1 text-base font-bold text-zinc-100">Restablecer contraseña</h2>
        <p className="mb-4 text-sm text-zinc-400">
          Usuario <span className="font-semibold text-zinc-100">{user.username}</span>
        </p>
        {(['Nueva contraseña', 'Confirmar contraseña'] as const).map((label, i) => (
          <label key={label} className="mb-3 block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              {label}
            </span>
            <div className="relative">
              <input
                type={inputType}
                value={i === 0 ? password : confirm}
                onChange={(e) => (i === 0 ? setPassword(e.target.value) : setConfirm(e.target.value))}
                autoComplete="new-password"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 pr-10 text-sm text-zinc-100 outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                title={visible ? 'Ocultar' : 'Mostrar'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 hover:text-zinc-200"
              >
                {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
          </label>
        ))}
        <p aria-live="polite" className={cn('mb-4 text-xs', matches ? 'text-emerald-400' : 'text-zinc-500')}>
          {matches ? 'Las contraseñas coinciden.' : 'Mínimo 8 caracteres y ambas iguales.'}
        </p>
        {error !== null && (
          <p role="alert" className="mb-4 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex-1 rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}
