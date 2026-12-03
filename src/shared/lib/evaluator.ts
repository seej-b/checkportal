import type { LogLevel } from '../types/common';

/** Veredicto objetivo compartido por los evaluadores de módulo. */
export type EvaluationVerdict = 'pass' | 'warn' | 'fail';
/** Fila desglosada de la tabla de veredicto: prueba, medición exacta y estado. */
export interface MetricRow {
  test: string;
  measurement: string;
  status: EvaluationVerdict | 'info';
}

export interface Evaluation {
  verdict: EvaluationVerdict;
  metrics: MetricRow[];
}

/**
 * Cascada estricta de veredicto (v0.10.0, auditada):
 * - RECHAZADO si CUALQUIERA da FAIL.
 * - OBSERVACIONES si no hay FAIL pero al menos 1 WARN.
 * - APTO solo si el 100% está en PASS. Prohibido verde con advertencias.
 * Las áreas sin probar deben aportar WARN, nunca PASS silencioso.
 */
export function combineVerdicts(parts: EvaluationVerdict[]): EvaluationVerdict {
  if (parts.includes('fail')) return 'fail';
  if (parts.includes('warn')) return 'warn';
  return 'pass';
}

function rowLogLevel(status: MetricRow['status']): LogLevel {
  if (status === 'fail') return 'error';
  if (status === 'warn') return 'warn';
  return 'info';
}

/** Vuelca un veredicto con sus filas al Log central. */
export function logEvaluation(
  push: (level: LogLevel, message: string) => void,
  title: string,
  evaluation: Evaluation,
): void {
  push('info', `${title}: ${evaluation.verdict.toUpperCase()}.`);
  evaluation.metrics.forEach((m) => push(rowLogLevel(m.status), `· [${m.status.toUpperCase()}] ${m.test} — ${m.measurement}`));
}
