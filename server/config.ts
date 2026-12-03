/** Config central del servidor. Solo backend: aquí viven los secretos Snipe-IT. */

export const PORT: number = Number.parseInt(process.env.PORT ?? '5055', 10);

export const DEMO_MODE: boolean =
  process.env.DEMO_MODE === 'true' ||
  process.env.VERCEL === '1' ||
  process.env.VERCEL_ENV !== undefined;

export function isDemoMode(): boolean {
  return DEMO_MODE;
}

export const SNIPE_BASE_URL: string = (process.env.SNIPE_BASE_URL ?? '').replace(/\/+$/, '');
export const SNIPE_API_TOKEN: string = process.env.SNIPE_API_TOKEN ?? '';
export const SNIPE_BAJAS_USER_ID: string = process.env.SNIPE_BAJAS_USER_ID ?? '';
export const SNIPE_TIMEOUT_MS = 12_000;

export const JWT_SECRET: string = process.env.JWT_SECRET ?? 'dev-only-change-me-min-32-chars!!';
export const ADMIN_USERNAME: string = process.env.ADMIN_USERNAME ?? 'admin';
export const ADMIN_PASSWORD: string = process.env.ADMIN_PASSWORD ?? 'CheckPortal2026!';
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

export function authConfigured(): boolean {
  return JWT_SECRET !== 'dev-only-change-me-min-32-chars!!' && JWT_SECRET.length >= 32;
}

export const ALLOWED_BRANDS = ['logitech', 'jabra', 'plantronics', 'genericas'] as const;
export type BrandKey = (typeof ALLOWED_BRANDS)[number];

export function isBrandKey(value: unknown): value is BrandKey {
  return typeof value === 'string' && (ALLOWED_BRANDS as readonly string[]).includes(value);
}

export function accessoryMap(): Record<BrandKey, string> {
  return {
    logitech: process.env.ACCESSORY_LOGITECH_ID ?? '',
    jabra: process.env.ACCESSORY_JABRA_ID ?? '',
    plantronics: process.env.ACCESSORY_PLANTRONICS_ID ?? '',
    genericas: process.env.ACCESSORY_GENERICAS_ID ?? '',
  };
}

export function snipeConfigured(): boolean {
  return Boolean(SNIPE_BASE_URL && SNIPE_API_TOKEN && SNIPE_BAJAS_USER_ID);
}
