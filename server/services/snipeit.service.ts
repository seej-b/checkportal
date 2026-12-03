import { SNIPE_API_TOKEN, SNIPE_BASE_URL, SNIPE_TIMEOUT_MS } from '../config.js';

export interface CheckoutInput {
  accessoryId: string;
  assignedToUserId: number;
  note: string;
}

export interface CheckoutFailure {
  ok: false;
  httpStatus: number;
  message: string;
  details: unknown;
}

export interface CheckoutSuccess {
  ok: true;
  data: unknown;
}

export type CheckoutResult = CheckoutSuccess | CheckoutFailure;

function hintForStatus(status: number, accessoryId: string): string {
  if (status === 401) return 'Token Snipe-IT inválido o sin permisos (401).';
  if (status === 404) return `Accesorio ${accessoryId} no encontrado en Snipe-IT (404).`;
  if (status === 422) return 'Snipe-IT rechazó el checkout por validación (422). Verifica assigned_to y stock.';
  return `Snipe-IT respondió ${status}.`;
}

export async function checkoutAccessory(input: CheckoutInput): Promise<CheckoutResult> {
  const url = `${SNIPE_BASE_URL}/accessories/${encodeURIComponent(input.accessoryId)}/checkout`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SNIPE_TIMEOUT_MS);

  try {
    const upstream = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${SNIPE_API_TOKEN}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        assigned_to: input.assignedToUserId,
        checkout_to_type: 'user',
        note: input.note,
      }),
    });

    const data: unknown = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      return {
        ok: false,
        httpStatus: upstream.status,
        message: hintForStatus(upstream.status, input.accessoryId),
        details: data,
      };
    }
    return { ok: true, data };
  } catch (err: unknown) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    throw new Error(
      isTimeout
        ? `Timeout contactando Snipe-IT (${SNIPE_TIMEOUT_MS}ms). Verifica red/VPN y SNIPE_BASE_URL.`
        : `Error de red contactando Snipe-IT: ${err instanceof Error ? err.message : String(err)}`,
    );
  } finally {
    clearTimeout(timeout);
  }
}
