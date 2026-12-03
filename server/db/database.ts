import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

/** Error explícito cuando SQLite no se puede abrir o crear. */
export class DbUnavailableError extends Error {
  readonly code = 'DB_UNAVAILABLE';

  constructor(message: string, options?: { cause?: unknown }) {
    super(message);
    this.name = 'DbUnavailableError';
    if (options?.cause !== undefined) {
      // Compatibilidad Node 20: asigna causa sin depender del segundo arg de Error.
      (this as { cause?: unknown }).cause = options.cause;
    }
  }
}

let instance: Database.Database | null = null;
let cachedPath: string | null = null;

/** Resuelve DB_PATH de forma perezosa para respetar .env en cada arranque. */
export function dbPath(): string {
  if (cachedPath !== null) return cachedPath;
  if (process.env.DB_PATH) {
    cachedPath = process.env.DB_PATH;
  } else if (process.platform === 'win32') {
    cachedPath = path.resolve(process.cwd(), 'data', 'checkportal.db');
  } else {
    cachedPath = '/app/data/checkportal.db';
  }
  return cachedPath;
}

export function getDb(): Database.Database {
  if (instance !== null) return instance;
  const file = dbPath();
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  } catch (err) {
    throw new DbUnavailableError(`No se pudo crear el directorio de la BD (${path.dirname(file)}).`, {
      cause: err,
    });
  }
  let db: Database.Database;
  try {
    db = new Database(file);
  } catch (err) {
    throw new DbUnavailableError(
      `No se pudo abrir SQLite en "${file}" (SQLITE_CANTOPEN o sin permisos).`,
      { cause: err },
    );
  }
  try {
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  } catch (err) {
    db.close();
    throw new DbUnavailableError('No se pudo configurar SQLite (PRAGMA WAL).', { cause: err });
  }
  instance = db;
  return instance;
}

export function closeDb(): void {
  if (instance !== null) {
    instance.close();
    instance = null;
  }
  cachedPath = null;
}

/** True si el error proviene de SQLite o de apertura indisponible. */
export function isDbError(err: unknown): boolean {
  if (err instanceof DbUnavailableError) return true;
  if (typeof err !== 'object' || err === null) return false;
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' && code.startsWith('SQLITE_');
}
