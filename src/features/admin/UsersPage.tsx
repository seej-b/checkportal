import { useCallback, useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { createUser, deleteUser, fetchUsers, updateUserPassword, type ManagedUser } from './api';
import { UsersTable } from './UsersTable';
import { UserFormModal } from './UserFormModal';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { ResetPasswordModal } from './ResetPasswordModal';

export function UsersPage(): JSX.Element {
  const { user } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<ManagedUser | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [toReset, setToReset] = useState<ManagedUser | null>(null);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const reload = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await fetchUsers());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo listar usuarios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function handleCreate(username: string, password: string): Promise<void> {
    setFormBusy(true);
    setFormError(null);
    try {
      await createUser(username, password);
      setShowForm(false);
      await reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo crear el usuario.');
    } finally {
      setFormBusy(false);
    }
  }

  async function handleResetPassword(password: string): Promise<void> {
    if (toReset === null) return;
    setResetBusy(true);
    setResetError(null);
    try {
      await updateUserPassword(toReset.id, password);
      setToReset(null);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'No se pudo actualizar la contraseña.');
    } finally {
      setResetBusy(false);
    }
  }

  async function handleDelete(): Promise<void> {
    if (toDelete === null) return;
    setDeleteBusy(true);
    try {
      await deleteUser(toDelete.id);
      setToDelete(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el usuario.');
      setToDelete(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <section aria-label="Gestión de Usuarios IT" className="mx-auto w-full max-w-3xl">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-zinc-100">Gestión de Usuarios IT</h1>
          <p className="text-xs text-zinc-500">Cuentas con acceso al panel de diagnóstico.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setShowForm(true);
          }}
          className="flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-3 text-sm font-semibold text-white hover:bg-sky-500"
        >
          <UserPlus size={16} aria-hidden="true" />
          Nuevo usuario
        </button>
      </div>
      {error !== null && (
        <p role="alert" className="mb-4 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
          {error}
        </p>
      )}
      {loading ? (
        <p className="py-8 text-center text-sm text-zinc-500">Cargando usuarios…</p>
      ) : (
        <UsersTable
          users={users}
          currentUsername={user?.username ?? null}
          onDelete={setToDelete}
          onResetPassword={(u) => {
            setResetError(null);
            setToReset(u);
          }}
        />
      )}
      {showForm && (
        <UserFormModal
          busy={formBusy}
          serverError={formError}
          onClose={() => setShowForm(false)}
          onSubmit={handleCreate}
        />
      )}
      {toDelete !== null && (
        <ConfirmDeleteModal
          user={toDelete}
          busy={deleteBusy}
          onCancel={() => setToDelete(null)}
          onConfirm={handleDelete}
        />
      )}
      {toReset !== null && (
        <ResetPasswordModal
          user={toReset}
          busy={resetBusy}
          serverError={resetError}
          onClose={() => setToReset(null)}
          onSubmit={handleResetPassword}
        />
      )}
    </section>
  );
}
