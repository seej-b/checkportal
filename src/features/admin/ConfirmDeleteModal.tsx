import type { ManagedUser } from './api';

interface Props {
  user: ManagedUser;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteModal({ user, busy, onCancel, onConfirm }: Props): JSX.Element {
  return (
    <div role="dialog" aria-modal="true" aria-label="Confirmar eliminación" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="mb-2 text-base font-bold text-zinc-100">Eliminar usuario</h2>
        <p className="mb-5 text-sm text-zinc-400">
          ¿Eliminar a <span className="font-semibold text-zinc-100">{user.username}</span>? Esta acción no se
          puede deshacer.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-lg border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
            className="flex-1 rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
          >
            {busy ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
}
