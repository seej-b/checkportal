import { LogOut, MonitorCheck } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';

export function Topbar(): JSX.Element {
  const secure = window.isSecureContext;
  const { user, logout } = useAuth();

  return (
    <header className="flex h-14 items-center justify-between border-b border-zinc-800 bg-zinc-900/80 px-4 backdrop-blur">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600/20 text-sky-300">
          <MonitorCheck size={18} aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-sm font-bold leading-tight text-zinc-100">CheckPortal</h1>
          <p className="text-[11px] leading-tight text-zinc-500">IT Peripheral Diagnostics</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {user !== null && (
          <span className="hidden text-xs text-zinc-400 sm:block">{user.username}</span>
        )}
        <span
          role="status"
          className={
            secure
              ? 'rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300'
              : 'rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300'
          }
        >
          {secure ? 'Contexto seguro' : 'Sin HTTPS: HID/USB limitados'}
        </span>
        {user !== null && (
          <button
            type="button"
            onClick={() => void logout()}
            title="Cerrar sesión"
            className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-700 px-2.5 text-xs font-semibold text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
          >
            <LogOut size={14} aria-hidden="true" />
            Cerrar sesión
          </button>
        )}
      </div>
    </header>
  );
}
