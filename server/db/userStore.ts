import bcrypt from 'bcryptjs';
import { isDemoMode } from '../config.js';
import { DbUnavailableError, getDb } from './database.js';
import {
  memCreateUser,
  memDeleteUser,
  memFindById,
  memFindByUsername,
  memInit,
  memListUsers,
  memUpdatePassword,
} from './memoryStore.js';

export interface StoreUser {
  id: number;
  username: string;
  password_hash: string;
  role: string;
  created_at: string;
}

let useMemoryFallback = false;
let initDone = false;

function shouldUseMemory(): boolean {
  if (isDemoMode()) return true;
  if (useMemoryFallback) return true;
  return false;
}

function tryGetDb(): ReturnType<typeof getDb> | null {
  if (shouldUseMemory()) return null;
  try {
    return getDb();
  } catch (err) {
    // Fallback to memory if SQLite cannot be opened (e.g. Vercel read-only FS)
    if (err instanceof DbUnavailableError) {
      // eslint-disable-next-line no-console
      console.warn('[CheckPortal] SQLite no disponible, activando modo demo en memoria:', (err as Error).message);
      useMemoryFallback = true;
      memInit();
      return null;
    }
    throw err;
  }
}

export function initUserStore(): void {
  if (initDone) return;
  initDone = true;
  if (isDemoMode()) {
    memInit();
    // eslint-disable-next-line no-console
    console.log('[CheckPortal] Modo demo activo: almacenamiento en memoria.');
    return;
  }
  // Try SQLite path; on failure fallback to memory
  const db = tryGetDb();
  if (db === null) {
    memInit();
    return;
  }
  // SQLite available: migrate via original flow is handled by initDb caller
}

export function listUsersStore(): StoreUser[] {
  const db = tryGetDb();
  if (db === null) return memListUsers() as StoreUser[];
  const rows = db.prepare('SELECT id, username, password_hash, role, created_at FROM users ORDER BY id ASC').all() as StoreUser[];
  return rows;
}

export function findByUsernameStore(username: string): StoreUser | undefined {
  const db = tryGetDb();
  if (db === null) return memFindByUsername(username) as StoreUser | undefined;
  const row = db.prepare('SELECT id, username, password_hash, role, created_at FROM users WHERE username = ?').get(username) as StoreUser | undefined;
  return row;
}

export function findByIdStore(id: number): StoreUser | undefined {
  const db = tryGetDb();
  if (db === null) return memFindById(id) as StoreUser | undefined;
  const row = db.prepare('SELECT id, username, password_hash, role, created_at FROM users WHERE id = ?').get(id) as StoreUser | undefined;
  return row;
}

export function createUserStore(username: string, password: string): StoreUser {
  const db = tryGetDb();
  if (db === null) return memCreateUser(username, password) as StoreUser;
  // SQLite path
  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username.trim()) as { id: number } | undefined;
  if (exists !== undefined) {
    const err = Object.assign(new Error('Ese nombre de usuario ya existe.'), { code: 'SQLITE_CONSTRAINT_UNIQUE' });
    throw err;
  }
  const info = db
    .prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
    .run(username.trim(), bcrypt.hashSync(password, 10), 'admin') as { lastInsertRowid: number | bigint };
  const created = db.prepare('SELECT id, username, password_hash, role, created_at FROM users WHERE id = ?').get(info.lastInsertRowid) as StoreUser;
  return created;
}

export function deleteUserStore(id: number): boolean {
  const db = tryGetDb();
  if (db === null) return memDeleteUser(id);
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(id) as { id: number } | undefined;
  if (target === undefined) return false;
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  return true;
}

export function updatePasswordStore(id: number, password: string): boolean {
  const db = tryGetDb();
  if (db === null) return memUpdatePassword(id, password);
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(id) as { id: number } | undefined;
  if (target === undefined) return false;
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 10), id);
  return true;
}

// Helper for auth routes to know if we are in memory mode (for logging)
export function isMemoryModeActive(): boolean {
  return shouldUseMemory();
}
