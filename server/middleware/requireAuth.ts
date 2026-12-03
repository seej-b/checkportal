import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { JWT_SECRET } from '../config.js';

export const AUTH_COOKIE = 'cp_session';

export interface AuthPayload {
  sub: number;
  username: string;
  role: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

function tokenFrom(req: Request): string | null {
  const cookieToken =
    typeof req.cookies?.[AUTH_COOKIE] === 'string' ? (req.cookies[AUTH_COOKIE] as string) : null;
  if (cookieToken) return cookieToken;
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice('Bearer '.length);
  return null;
}

/** Rechaza con 401 si no hay JWT válido en cookie httpOnly o Bearer. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = tokenFrom(req);
  if (!token) {
    res.status(401).json({ ok: false, error: 'No autenticado.', code: 'UNAUTHORIZED' });
    return;
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET) as unknown as AuthPayload;
    next();
  } catch {
    res.status(401).json({ ok: false, error: 'Sesión inválida o expirada.', code: 'INVALID_SESSION' });
  }
}
