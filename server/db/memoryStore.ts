import bcrypt from 'bcryptjs';
import { ADMIN_PASSWORD, ADMIN_USERNAME } from '../config.js';

export interface MemoryUser {
  id: number;
  username: string;
  password_hash: string;
  role: string;
  created_at: string;
}

let usersById: Map<number, MemoryUser> | null = null;
let usersByUsername: Map<string, number> | null = null;
let nextId = 1;
let initialized = false;

function ensureStore(): void {
  if (usersById !== null && usersByUsername !== null) return;
  usersById = new Map();
  usersByUsername = new Map();
  nextId = 1;
  initialized = false;
}

function nowIso(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function seedIfEmpty(): void {
  ensureStore();
  if (initialized) return;
  initialized = true;
  if ((usersById as Map<number, MemoryUser>).size > 0) return;
  const hash = bcrypt.hashSync(ADMIN_PASSWORD, 10);
  const admin: MemoryUser = {
    id: nextId++,
    username: ADMIN_USERNAME,
    password_hash: hash,
    role: 'admin',
    created_at: nowIso(),
  };
  (usersById as Map<number, MemoryUser>).set(admin.id, admin);
  (usersByUsername as Map<string, number>).set(admin.username, admin.id);
  // eslint-disable-next-line no-console
  console.log(`[CheckPortal] Modo demo: usuario inicial "${ADMIN_USERNAME}" creado en memoria.`);
}

export function memInit(): void {
  ensureStore();
  seedIfEmpty();
}

export function memListUsers(): MemoryUser[] {
  ensureStore();
  seedIfEmpty();
  return Array.from((usersById as Map<number, MemoryUser>).values()).sort((a, b) => a.id - b.id);
}

export function memFindByUsername(username: string): MemoryUser | undefined {
  ensureStore();
  seedIfEmpty();
  const id = (usersByUsername as Map<string, number>).get(username);
  if (id === undefined) return undefined;
  return (usersById as Map<number, MemoryUser>).get(id);
}

export function memFindById(id: number): MemoryUser | undefined {
  ensureStore();
  seedIfEmpty();
  return (usersById as Map<number, MemoryUser>).get(id);
}

export function memCreateUser(username: string, password: string): MemoryUser {
  ensureStore();
  seedIfEmpty();
  const trimmed = username.trim();
  if ((usersByUsername as Map<string, number>).has(trimmed)) {
    throw Object.assign(new Error('Ese nombre de usuario ya existe.'), { code: 'SQLITE_CONSTRAINT_UNIQUE' });
  }
  const hash = bcrypt.hashSync(password, 10);
  const user: MemoryUser = {
    id: nextId++,
    username: trimmed,
    password_hash: hash,
    role: 'admin',
    created_at: nowIso(),
  };
  (usersById as Map<number, MemoryUser>).set(user.id, user);
  (usersByUsername as Map<string, number>).set(user.username, user.id);
  return user;
}

export function memDeleteUser(id: number): boolean {
  ensureStore();
  seedIfEmpty();
  const user = (usersById as Map<number, MemoryUser>).get(id);
  if (!user) return false;
  (usersById as Map<number, MemoryUser>).delete(id);
  (usersByUsername as Map<string, number>).delete(user.username);
  return true;
}

export function memUpdatePassword(id: number, password: string): boolean {
  ensureStore();
  seedIfEmpty();
  const user = (usersById as Map<number, MemoryUser>).get(id);
  if (!user) return false;
  user.password_hash = bcrypt.hashSync(password, 10);
  (usersById as Map<number, MemoryUser>).set(id, user);
  return true;
}

export function memReset(): void {
  usersById = null;
  usersByUsername = null;
  nextId = 1;
  initialized = false;
}
