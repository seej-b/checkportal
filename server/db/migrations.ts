import type Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { DbUnavailableError } from './database.js';
import { ADMIN_PASSWORD, ADMIN_USERNAME } from '../config.js';

export interface Migration {
  version: number;
  name: string;
  up: (db: Database.Database) => void;
}

function migrateToV1(db: Database.Database): void {
  db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);
  const row = db.prepare('SELECT COUNT(*) AS total FROM users').get() as { total: number };
  if (row.total > 0) return;
  const passwordHash = bcrypt.hashSync(ADMIN_PASSWORD, 10);
  db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run(
    ADMIN_USERNAME,
    passwordHash,
    'admin',
  );
  // eslint-disable-next-line no-console
  console.log(`[CheckPortal] Usuario inicial creado: "${ADMIN_USERNAME}".`);
}

/**
 * Historial de migraciones. Añadir futuras versiones al final
 * (ej. { version: 2, name: '...', up(db) { db.exec('ALTER TABLE ...'); } }).
 * Cada bloque solo se aplica si user_version < version: datos existentes intactos.
 */
export const MIGRATIONS: Migration[] = [{ version: 1, name: 'users-table-admin-seed', up: migrateToV1 }];

export const SCHEMA_VERSION: number = MIGRATIONS.reduce((max, m) => Math.max(max, m.version), 0);

function readVersion(db: Database.Database): number {
  try {
    const value = db.pragma('user_version', { simple: true }) as unknown;
    return typeof value === 'number' ? value : 0;
  } catch {
    return 0;
  }
}

/** Aplica migraciones pendientes en transacción y fija user_version. Idempotente. */
export function migrate(db: Database.Database): void {
  const current = readVersion(db);
  const pending = MIGRATIONS.filter((m) => m.version > current).sort((a, b) => a.version - b.version);
  if (pending.length === 0) return;
  const runPending = db.transaction((list: Migration[]) => {
    for (const m of list) {
      m.up(db);
      db.pragma(`user_version = ${m.version}`);
    }
  });
  try {
    runPending(pending);
  } catch (err) {
    throw new DbUnavailableError('Fallo al aplicar migraciones SQLite.', { cause: err });
  }
}
