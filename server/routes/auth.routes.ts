import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_SECRET, SESSION_TTL_SECONDS } from '../config.js';
import { findByUsernameStore } from '../db/userStore.js';
import { ApiError, dbUnavailable, sendError } from '../lib/httpError.js';
import { AUTH_COOKIE, requireAuth, type AuthPayload } from '../middleware/requireAuth.js';

export const authRouter = Router();

interface LoginBody {
  username?: unknown;
  password?: unknown;
}

interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  role: string;
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000,
  };
}

authRouter.post('/auth/login', (req: Request, res: Response): void => {
  try {
    const { username, password } = req.body as LoginBody;
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      sendError(res, new ApiError(400, 'BAD_REQUEST', 'Usuario y contraseña requeridos.'));
      return;
    }
    let user: UserRow | undefined;
    try {
      user = findByUsernameStore(username.trim()) as UserRow | undefined;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[CheckPortal] /auth/login sin BD:', err);
      sendError(res, dbUnavailable());
      return;
    }
    const valid = user !== undefined && bcrypt.compareSync(password, user.password_hash);
    if (!valid || user === undefined) {
      sendError(res, new ApiError(401, 'INVALID_CREDENTIALS', 'Credenciales inválidas.'));
      return;
    }
    const payload: AuthPayload = { sub: user.id, username: user.username, role: user.role };
    let token: string;
    try {
      token = jwt.sign(payload, JWT_SECRET, { expiresIn: SESSION_TTL_SECONDS });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[CheckPortal] /auth/login sin firma JWT:', err);
      sendError(res, new ApiError(500, 'SESSION_SIGN_FAILED', 'No se pudo generar la sesión.'));
      return;
    }
    res.cookie(AUTH_COOKIE, token, cookieOptions());
    res.json({ ok: true, user: { id: user.id, username: user.username, role: user.role } });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[CheckPortal] /auth/login error inesperado:', err);
    sendError(res, err);
  }
});

authRouter.post('/auth/logout', (_req: Request, res: Response): void => {
  try {
    res.clearCookie(AUTH_COOKIE, { ...cookieOptions(), maxAge: undefined });
    res.json({ ok: true, message: 'Sesión cerrada.' });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[CheckPortal] /auth/logout error inesperado:', err);
    sendError(res, err);
  }
});

authRouter.get('/auth/me', requireAuth, (req: Request, res: Response): void => {
  try {
    const user = req.user as AuthPayload;
    res.json({ ok: true, user: { id: user.sub, username: user.username, role: user.role } });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[CheckPortal] /auth/me error inesperado:', err);
    sendError(res, err);
  }
});
