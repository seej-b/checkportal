import { NavLink } from 'react-router-dom';
import { Cpu, Headphones, Keyboard, LogOut, Mouse, LayoutDashboard, Users } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { useAuth } from '@/features/auth/AuthContext';

const LINKS = [
  { to: '/', label: 'Panel', icon: LayoutDashboard, end: true },
  { to: '/dispositivos', label: 'Dispositivos', icon: Cpu, end: false },
  { to: '/diademas', label: 'Diademas', icon: Headphones, end: false },
  { to: '/teclados', label: 'Teclados', icon: Keyboard, end: false },
  { to: '/ratones', label: 'Ratones', icon: Mouse, end: false },
] as const;

const ADMIN_LINKS = [{ to: '/usuarios', label: 'Usuarios', icon: Users, end: false }] as const;

function linkClass(isActive: boolean): string {
  return cn(
    'flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm transition-colors',
    isActive ? 'bg-sky-600/20 text-sky-200' : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100',
  );
}

export function Sidebar(): JSX.Element {
  const { logout } = useAuth();

  return (
    <nav aria-label="Navegación principal" className="flex h-full flex-col gap-1 p-3">
      <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        Diagnóstico IT
      </p>
      {LINKS.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => linkClass(isActive)}>
          <Icon size={18} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
      <p className="px-2 pb-2 pt-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        Administración
      </p>
      {ADMIN_LINKS.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => linkClass(isActive)}>
          <Icon size={18} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
      <button
        type="button"
        onClick={() => void logout()}
        className="mt-auto flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
      >
        <LogOut size={18} aria-hidden="true" />
        Cerrar sesión
      </button>
    </nav>
  );
}
