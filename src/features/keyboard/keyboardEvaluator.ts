import { combineVerdicts, type Evaluation, type EvaluationVerdict } from '@/shared/lib/evaluator';

export interface KeyboardEvalInput {
  testedCount: number;
  totalKeys: number;
  rolloverMax: number;
  stuckCount: number;
  cableEvents: number;
}

export function evaluateKeyboard(input: KeyboardEvalInput): Evaluation {
  const metrics: Evaluation['metrics'] = [];
  const parts: EvaluationVerdict[] = [];

  const pct = input.totalKeys === 0 ? 0 : Math.round((input.testedCount / input.totalKeys) * 100);
  if (input.testedCount === 0) {
    parts.push('warn');
    metrics.push({ test: 'Cobertura de teclas', measurement: '0 probadas', status: 'warn' });
  } else if (input.testedCount >= input.totalKeys) {
    parts.push('pass');
    metrics.push({ test: 'Cobertura de teclas', measurement: `${input.testedCount}/${input.totalKeys} (100%)`, status: 'pass' });
  } else {
    parts.push('warn');
    metrics.push({ test: 'Cobertura de teclas', measurement: `${input.testedCount}/${input.totalKeys} (${pct}%)`, status: 'warn' });
  }

  if (input.rolloverMax >= 6) {
    parts.push('pass');
    metrics.push({ test: 'N-Key Rollover', measurement: `${input.rolloverMax} simultáneas (6KRO)`, status: 'pass' });
  } else if (input.rolloverMax === 0) {
    parts.push('warn');
    metrics.push({ test: 'N-Key Rollover', measurement: 'sin medir', status: 'warn' });
  } else {
    parts.push('warn');
    metrics.push({ test: 'N-Key Rollover', measurement: `máx ${input.rolloverMax}, prueba 6+`, status: 'warn' });
  }

  if (input.stuckCount > 0) {
    parts.push('fail');
    metrics.push({ test: 'Teclas pegadas', measurement: `${input.stuckCount} pegada(s)`, status: 'fail' });
  } else {
    parts.push('pass');
    metrics.push({ test: 'Teclas pegadas', measurement: '0 pegadas', status: 'pass' });
  }

  if (input.cableEvents > 0) {
    parts.push('warn');
    metrics.push({ test: 'Intermitencia de cable', measurement: `${input.cableEvents} evento(s)`, status: 'warn' });
  }

  return { verdict: combineVerdicts(parts), metrics };
}
