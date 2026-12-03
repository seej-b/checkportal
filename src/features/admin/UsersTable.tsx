import { Key, Trash2 } from 'lucide-react';
import type { ManagedUser } from './api';

interface Props {
  users: ManagedUser[];
  currentUsername: string | null;
  onDelete: (user: ManagedUser) => void;
  onResetPassword: (user: ManagedUser) => void;
}

export function UsersTable({ users, currentUsername, onDelete, onResetPassword }: Props): JSX.Element {
  if (users.length === 0) {
    return <p className="py-8 text-center text-sm text-zinc-500">Sin usuarios registrados.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-800">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-800 bg-zinc-900 text-xs uppercase tracking-wider text-zinc-500">
            <th className="px-4 py-3">Usuario</th>
            <th className="px-4 py-3">Rol</th>
            <th className="px-4 py-3">Creado</th>
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const isSelf = currentUsername !== null && u.username === currentUsername;
            return (
              <tr key={u.id} className="border-b border-zinc-800/60 last:border-0 hover:bg-zinc-900/60">
                <td className="px-4 py-2.5 font-medium text-zinc-100">
                  {u.username}
                  {isSelf && (
                    <span className="ml-2 rounded-full bg-sky-600/20 px-2 py-0.5 text-[11px] text-sky-300">
                      tú
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-zinc-400">{u.role}</td>
                <td className="px-4 py-2.5 text-zinc-500">{u.created_at}</td>
                <td className="px-4 py-2.5 text-right">
                  <span className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onResetPassword(u)}
                      title={`Restablecer contraseña de ${u.username}`}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-zinc-700 text-zinc-400 transition-colors hover:border-sky-500/50 hover:text-sky-300"
                    >
                      <Key size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => onDelete(u)}
                      title={isSelf ? 'No puedes eliminarte' : `Eliminar ${u.username}`}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-zinc-700 text-zinc-400 transition-colors hover:border-rose-500/50 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
