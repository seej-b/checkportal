import type { MetricRow } from '@/shared/lib/evaluator';

/** Clasificación de errores de descriptor USB: definitivo (baja) o recuperable. */

export type UsbErrorVerdict = 'none' | 'recoverable' | 'rejected';

export interface UsbErrorEvalInput {
  attempts: number;
  failures: number;
  hasValidIdentity: boolean;
  validLabel?: string | null;
  validVidPid?: string | null;
}

export interface UsbErrorEvaluation {
  verdict: UsbErrorVerdict;
  row: MetricRow | null;
  shouldDispose: boolean;
}

export const DESCRIPTOR_MAX_RETRIES = 3;

export function evaluateUsbError(input: UsbErrorEvalInput): UsbErrorEvaluation {
  if (input.failures <= 0) {
    return { verdict: 'none', row: null, shouldDispose: false };
  }
  if (input.hasValidIdentity) {
    return {
      verdict: 'recoverable',
      row: {
        test: 'Descriptor USB',
        measurement: `solventado tras reconexión (${input.validLabel ?? 'dispositivo'} · ${input.validVidPid ?? 'VID:PID válido'})`,
        status: 'info',
      },
      shouldDispose: false,
    };
  }
  if (input.failures >= DESCRIPTOR_MAX_RETRIES || input.attempts >= DESCRIPTOR_MAX_RETRIES) {
    return {
      verdict: 'rejected',
      row: {
        test: 'Descriptor USB',
        measurement: `VID 0x0000 tras ${DESCRIPTOR_MAX_RETRIES} reintentos`,
        status: 'fail',
      },
      shouldDispose: true,
    };
  }
  return {
    verdict: 'recoverable',
    row: {
      test: 'Descriptor USB',
      measurement: `${input.failures} fallo(s), en observación`,
      status: 'warn',
    },
    shouldDispose: false,
  };
}
