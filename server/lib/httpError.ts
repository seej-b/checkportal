import type { Response } from 'express';
import { DbUnavailableError, isDbError } from '../db/database.js';

export interface ApiErrorBody {
  ok: false;
  error: string;
  code?: string;
}

/** Error HTTP con envelope JSON estándar { ok: false, error, code? }. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function dbUnavailable(): ApiError {
  return new ApiError(503, 'DB_UNAVAILABLE', 'Base de datos no disponible');
}

/** Normaliza cualquier excepción a ApiError con su estado HTTP. */
export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err instanceof DbUnavailableError || isDbError(err)) return dbUnavailable();
  const details = err as { status?: unknown; statusCode?: unknown; type?: unknown } | null;
  if (details !== null && typeof details === 'object' && details.type === 'entity.parse.failed') {
    return new ApiError(400, 'INVALID_JSON', 'Cuerpo JSON inválido.');
  }
  const status =
    details !== null && typeof details === 'object'
      ? typeof details.statusCode === 'number'
        ? details.statusCode
        : typeof details.status === 'number'
          ? details.status
          : 500
      : 500;
  if (status === 400) return new ApiError(400, 'BAD_REQUEST', 'Solicitud inválida.');
  if (status === 401) return new ApiError(401, 'UNAUTHORIZED', 'No autenticado.');
  if (status === 403) return new ApiError(403, 'FORBIDDEN', 'Acceso denegado.');
  if (status === 404) return new ApiError(404, 'NOT_FOUND', 'Recurso no encontrado.');
  if (status === 503) return dbUnavailable();
  return new ApiError(500, 'INTERNAL_ERROR', 'Error interno del servidor');
}

export function sendError(res: Response, err: unknown): void {
  const api = toApiError(err);
  res.status(api.status).json({ ok: false, error: api.message, code: api.code } as ApiErrorBody);
}
