import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { MonitorCheck } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { DEMO_PASSWORD, DEMO_USERNAME } from '../api';

export function LoginPage(): JSX.Element {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(username.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setBusy(false);
    }
  }

  const isDemo = import.meta.env.VITE_DEMO_MODE === 'true' || window.location.hostname.includes('vercel.app');

  return (
    <div className="flex min-h-full items-center justify-center bg-zinc-950 px-4 py-10">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-xl"
      >
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600/20 text-sky-300">
            <MonitorCheck size={20} aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-base font-bold text-zinc-100">CheckPortal</h1>
            <p className="text-xs text-zinc-500">IT Peripheral Diagnostic Suite</p>
          </div>
        </div>
        {isDemo && (
          <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <span className="font-semibold">Modo demo:</span> usa <code className="rounded bg-zinc-800 px-1 py-0.5 text-amber-100">{DEMO_USERNAME}</code> /{' '}
            <code className="rounded bg-zinc-800 px-1 py-0.5 text-amber-100">{DEMO_PASSWORD}</code>
          </div>
        )}
        <label className="mb-3 block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Usuario
          </span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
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
            autoComplete="current-password"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500"
          />
        </label>
        {error !== null && (
          <p role="alert" className="mb-4 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || username.trim() === '' || password === ''}
          className="w-full rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Verificando…' : 'Iniciar sesión'}
        </button>
      </form>
    </div>
  );
}
