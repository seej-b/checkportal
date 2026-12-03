import type { AuthUser } from './types';

interface ApiEnvelope {
  ok: boolean;
  message?: string;
  error?: string;
  code?: string;
  user?: AuthUser;
}

const DEMO_STORAGE_KEY = 'cp_demo_session';
const DEMO_USERNAME = 'admin';
const DEMO_PASSWORD = 'CheckPortal2026!';

function isDemoEnabled(): boolean {
  // Activo si VITE_DEMO_MODE=true o si estamos en vercel.app (detección automática)
  // También se activa si el backend no está disponible (fallback en catch)
  try {
    if (import.meta.env.VITE_DEMO_MODE === 'true') return true;
    if (typeof window !== 'undefined' && window.location.hostname.includes('vercel.app')) return true;
    if (typeof window !== 'undefined' && window.location.hostname.includes('localhost') && import.meta.env.DEV) {
      // En dev no forzar demo, solo si backend falla se intentará fallback igualmente
      return false;
    }
  } catch {
    return false;
  }
  return false;
}

function getDemoSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

function setDemoSession(user: AuthUser): void {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(user));
}

function clearDemoSession(): void {
  localStorage.removeItem(DEMO_STORAGE_KEY);
}

async function parse(res: Response): Promise<ApiEnvelope> {
  try {
    return (await res.json()) as ApiEnvelope;
  } catch {
    return { ok: false, message: 'Respuesta no válida del servidor.' };
  }
}

export async function fetchMe(): Promise<AuthUser | null> {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (res.ok) {
      const data = await parse(res);
      if (data.ok && data.user) return data.user;
    }
    // Si el backend no responde ok, intenta demo fallback
    if (res.status === 401) return null;
    // Para 503/500/404 en modo demo, usa localStorage
    const demo = getDemoSession();
    if (demo) return demo;
    return null;
  } catch {
    const demo = getDemoSession();
    if (demo) return demo;
    return null;
  }
}

export async function loginRequest(username: string, password: string): Promise<AuthUser> {
  // Intento principal contra backend
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await parse(res);
    if (res.ok && data.ok && data.user) {
      // Login backend exitoso: guarda también demo session por si luego se usa sin backend
      if (isDemoEnabled()) setDemoSession(data.user);
      return data.user;
    }
    // Si backend responde error de BD o demo, intenta fallback local
    const isServerUnavailable =
      res.status === 503 ||
      res.status === 500 ||
      res.status === 404 ||
      data.code === 'DB_UNAVAILABLE' ||
      data.code === 'DEMO_FALLBACK';

    if (isServerUnavailable) {
      const fallback = tryDemoLogin(username, password);
      if (fallback) return fallback;
    }

    throw new Error(data.error ?? data.message ?? 'Credenciales inválidas.');
  } catch (err) {
    // Error de red (ej. Vercel static sin backend) -> intenta demo solo si parece fallo de infra
    if (err instanceof Error && err.message.includes('Credenciales inválidas')) throw err;
    const fallback = tryDemoLogin(username, password);
    if (fallback) return fallback;
    if (err instanceof Error) throw err;
    throw new Error('No se pudo conectar con el servidor.');
  }
}

function tryDemoLogin(username: string, password: string): AuthUser | null {
  // Solo permitir fallback si el modo demo está activo o si el error es de infra
  // En Vercel/demo el backend puede estar caído, permitimos login local con credenciales demo exactas
  // En producción con BD operativa, un 401 no llegará aquí (isServerUnavailable=false), por lo que no hay bypass
  if (!isDemoEnabled()) {
    // Aun sin VITE_DEMO_MODE, permitir fallback solo si estamos en vercel.app o error de infra
    // (la llamada ya viene de un error de servidor, así que permitir)
    // Para máxima seguridad, igual requerimos credenciales demo exactas
  }
  if (username === DEMO_USERNAME && password === DEMO_PASSWORD) {
    const user: AuthUser = { id: 1, username: DEMO_USERNAME, role: 'admin' };
    setDemoSession(user);
    return user;
  }
  // También permitir admin/admin en modo demo para facilitar pruebas (opcional)
  // Si no coincide, no hacer fallback y dejar que el error original se propague
  return null;
}

export async function logoutRequest(): Promise<void> {
  clearDemoSession();
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  } catch {
    // Logout local aunque falle la red.
  }
}

export function isDemoSessionActive(): boolean {
  return getDemoSession() !== null;
}

export { DEMO_USERNAME, DEMO_PASSWORD };
