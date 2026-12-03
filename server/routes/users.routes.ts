import { Router, type Request, type Response } from 'express';
import { ApiError, sendError } from '../lib/httpError.js';
import type { AuthPayload } from '../middleware/requireAuth.js';
import {
  createUserStore,
  deleteUserStore,
  findByIdStore,
  findByUsernameStore,
  listUsersStore,
  updatePasswordStore,
} from '../db/userStore.js';

export const usersRouter = Router();

interface PublicUser {
  id: number;
  username: string;
  role: string;
  created_at: string;
}

interface CreateBody {
  username?: unknown;
  password?: unknown;
}

interface PasswordBody {
  password?: unknown;
}

function toPublic(row: Record<string, unknown>): PublicUser {
  return {
    id: row['id'] as number,
    username: row['username'] as string,
    role: row['role'] as string,
    created_at: row['created_at'] as string,
  };
}

usersRouter.get('/users', (_req: Request, res: Response): void => {
  try {
    const rows = listUsersStore() as unknown as Record<string, unknown>[];
    res.json({ ok: true, users: rows.map(toPublic) });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[CheckPortal] /users error inesperado:', err);
    sendError(res, err);
  }
});

usersRouter.post('/users', (req: Request, res: Response): void => {
  try {
    const { username, password } = req.body as CreateBody;
    if (typeof username !== 'string' || username.trim().length < 3) {
      sendError(res, new ApiError(400, 'BAD_REQUEST', 'El usuario requiere mínimo 3 caracteres.'));
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      sendError(res, new ApiError(400, 'BAD_REQUEST', 'La contraseña requiere mínimo 8 caracteres.'));
      return;
    }
    const exists = findByUsernameStore(username.trim());
    if (exists !== undefined) {
      sendError(res, new ApiError(400, 'USERNAME_TAKEN', 'Ese nombre de usuario ya existe.'));
      return;
    }
    let created: Record<string, unknown>;
    try {
      created = createUserStore(username.trim(), password) as unknown as Record<string, unknown>;
    } catch (err) {
      if ((err as { code?: unknown }).code === 'SQLITE_CONSTRAINT_UNIQUE') {
        sendError(res, new ApiError(400, 'USERNAME_TAKEN', 'Ese nombre de usuario ya existe.'));
        return;
      }
      throw err;
    }
    res.status(201).json({ ok: true, user: toPublic(created) });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[CheckPortal] POST /users error inesperado:', err);
    sendError(res, err);
  }
});

usersRouter.delete('/users/:id', (req: Request, res: Response): void => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      sendError(res, new ApiError(400, 'BAD_REQUEST', 'Identificador de usuario inválido.'));
      return;
    }
    const self = (req.user as AuthPayload).sub;
    if (id === self) {
      sendError(
        res,
        new ApiError(403, 'SELF_DELETE', 'No puedes eliminar tu propio usuario administrador.'),
      );
      return;
    }
    const target = findByIdStore(id);
    if (target === undefined) {
      sendError(res, new ApiError(404, 'NOT_FOUND', 'Usuario no encontrado.'));
      return;
    }
    deleteUserStore(id);
    res.json({ ok: true, message: 'Usuario eliminado.' });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[CheckPortal] DELETE /users error inesperado:', err);
    sendError(res, err);
  }
});

usersRouter.patch('/users/:id/password', (req: Request, res: Response): void => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      sendError(res, new ApiError(400, 'BAD_REQUEST', 'Identificador de usuario inválido.'));
      return;
    }
    const { password } = req.body as PasswordBody;
    if (typeof password !== 'string' || password.length < 8) {
      sendError(res, new ApiError(400, 'BAD_REQUEST', 'La contraseña requiere mínimo 8 caracteres.'));
      return;
    }
    const target = findByIdStore(id);
    if (target === undefined) {
      sendError(res, new ApiError(404, 'NOT_FOUND', 'Usuario no encontrado.'));
      return;
    }
    updatePasswordStore(id, password);
    res.json({ ok: true, message: 'Contraseña actualizada correctamente' });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[CheckPortal] PATCH /users/:id/password error inesperado:', err);
    sendError(res, err);
  }
});
