import { combineVerdicts, type Evaluation, type EvaluationVerdict } from '@/shared/lib/evaluator';

export interface HeadsetEvalInput {
  maxLevel: number;
  mutePassed: boolean | null;
  leftTested: boolean;
  rightTested: boolean;
  cableCuts: number | null;
}

export function evaluateHeadset(input: HeadsetEvalInput): Evaluation {
  const metrics: Evaluation['metrics'] = [];
  const parts: EvaluationVerdict[] = [];

  if (input.maxLevel <= 0) {
    parts.push('warn');
    metrics.push({ test: 'Micrófono', measurement: 'sin señal', status: 'warn' });
  } else {
    parts.push('pass');
    metrics.push({ test: 'Micrófono', measurement: `pico RMS ${input.maxLevel}%`, status: 'pass' });
  }

  if (input.mutePassed === true) {
    parts.push('pass');
    metrics.push({ test: 'Botón MUTE', measurement: '<2% durante 1 s', status: 'pass' });
  } else if (input.mutePassed === false) {
    parts.push('fail');
    metrics.push({ test: 'Botón MUTE', measurement: 'no cayó a <2%', status: 'fail' });
  } else {
    parts.push('warn');
    metrics.push({ test: 'Botón MUTE', measurement: 'pendiente', status: 'warn' });
  }

  if (input.leftTested && input.rightTested) {
    parts.push('pass');
    metrics.push({ test: 'Canales L/R', measurement: 'L y R confirmados', status: 'pass' });
  } else if (input.leftTested || input.rightTested) {
    parts.push('warn');
    metrics.push({ test: 'Canales L/R', measurement: `solo ${input.leftTested ? 'L' : 'R'}`, status: 'warn' });
  } else {
    parts.push('warn');
    metrics.push({ test: 'Canales L/R', measurement: 'sin probar', status: 'warn' });
  }

  if (input.cableCuts === null) {
    parts.push('warn');
    metrics.push({ test: 'Estabilidad de cable', measurement: 'sin monitorear', status: 'warn' });
  } else if (input.cableCuts === 0) {
    parts.push('pass');
    metrics.push({ test: 'Estabilidad de cable', measurement: '0 cortes en 15 s', status: 'pass' });
  } else {
    parts.push('fail');
    metrics.push({ test: 'Estabilidad de cable', measurement: `${input.cableCuts} corte(s)`, status: 'fail' });
  }

  return { verdict: combineVerdicts(parts), metrics };
}
