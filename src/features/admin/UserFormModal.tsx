import { useState, type FormEvent } from 'react';

interface Props {
  busy: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (username: string, password: string) => Promise<void>;
}

export function UserFormModal({ busy, serverError, onClose, onSubmit }: Props): JSX.Element {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (username.trim().length < 3) {
      setLocalError('El usuario requiere mínimo 3 caracteres.');
      return;
    }
    if (password.length < 8) {
      setLocalError('La contraseña requiere mínimo 8 caracteres.');
      return;
    }
    setLocalError(null);
    await onSubmit(username.trim(), password);
  }

  const error = localError ?? serverError;

  return (
    <div role="dialog" aria-modal="true" aria-label="Nuevo usuario" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
      >
        <h2 className="mb-4 text-base font-bold text-zinc-100">Nuevo usuario IT</h2>
        <label className="mb-3 block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Usuario
          </span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="off"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500"
          />
        </label>
        <label className="mb-4 block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Contraseña
          </span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500"
          />
        </label>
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
            disabled={busy}
            className="flex-1 rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {busy ? 'Creando…' : 'Crear'}
          </button>
        </div>
      </form>
    </div>
  );
}
