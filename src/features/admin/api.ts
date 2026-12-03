export interface ManagedUser {
  id: number;
  username: string;
  role: string;
  created_at: string;
}

interface Envelope {
  ok: boolean;
  error?: string;
  message?: string;
  users?: ManagedUser[];
  user?: ManagedUser;
}

async function parse(res: Response): Promise<Envelope> {
  try {
    return (await res.json()) as Envelope;
  } catch {
    return { ok: false, error: 'Respuesta no válida del servidor.' };
  }
}

function throwIfError(res: Response, data: Envelope, fallback: string): void {
  if (!res.ok || !data.ok) {
    throw new Error(data.error ?? data.message ?? fallback);
  }
}

export async function fetchUsers(): Promise<ManagedUser[]> {
  const res = await fetch('/api/users', { credentials: 'include' });
  const data = await parse(res);
  throwIfError(res, data, 'No se pudo listar usuarios.');
  return data.users ?? [];
}

export async function createUser(username: string, password: string): Promise<ManagedUser> {
  const res = await fetch('/api/users', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await parse(res);
  throwIfError(res, data, 'No se pudo crear el usuario.');
  if (!data.user) throw new Error('Respuesta sin usuario.');
  return data.user;
}

export async function deleteUser(id: number): Promise<void> {
  const res = await fetch(`/api/users/${id}`, { method: 'DELETE', credentials: 'include' });
  const data = await parse(res);
  throwIfError(res, data, 'No se pudo eliminar el usuario.');
}

export async function updateUserPassword(id: number, password: string): Promise<void> {
  const res = await fetch(`/api/users/${id}/password`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = await parse(res);
  throwIfError(res, data, 'No se pudo actualizar la contraseña.');
}
