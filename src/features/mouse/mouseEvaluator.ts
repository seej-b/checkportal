import { combineVerdicts, type Evaluation, type EvaluationVerdict } from '@/shared/lib/evaluator';
import { DOUBLE_CLICK_THRESHOLD_MS } from './types';

export interface MouseEvalInput {
  leftClicks: number;
  middleClicks: number;
  rightClicks: number;
  doubleClickFaults: number;
  dragPasses: number;
  dragFails: number;
  wheelUp: number;
  wheelDown: number;
  invertedEvents: number;
  selectionAttempts: number;
  selectionDrops: number;
}

/** Estabilidad = (1 - invertidos/totales) * 100. Sin eventos → 100 (neutro). */
export function scrollStability(wheelUp: number, wheelDown: number, invertedEvents: number): number {
  const total = wheelUp + wheelDown;
  if (total === 0) return 100;
  return Math.round((1 - invertedEvents / total) * 100);
}

export function evaluateMouse(input: MouseEvalInput): Evaluation {
  const metrics: Evaluation['metrics'] = [];
  const parts: EvaluationVerdict[] = [];

  const totalClicks = input.leftClicks + input.middleClicks + input.rightClicks;
  if (totalClicks === 0) {
    parts.push('warn');
    metrics.push({ test: 'Rebote doble clic', measurement: 'sin clics', status: 'warn' });
  } else if (input.doubleClickFaults > 0) {
    parts.push('fail');
    metrics.push({
      test: 'Rebote doble clic',
      measurement: `${input.doubleClickFaults} rebote(s) <${DOUBLE_CLICK_THRESHOLD_MS} ms`,
      status: 'fail',
    });
  } else {
    parts.push('pass');
    metrics.push({ test: 'Rebote doble clic', measurement: `0 rebotes · ${totalClicks} clics`, status: 'pass' });
  }

  metrics.push({
    test: 'Balance de clics',
    measurement: `L:${input.leftClicks} R:${input.rightClicks} C:${input.middleClicks}`,
    status: 'info',
  });

  const dragTotal = input.dragPasses + input.dragFails;
  if (dragTotal === 0) {
    parts.push('warn');
    metrics.push({ test: 'Drag & Hold', measurement: 'sin probar', status: 'warn' });
  } else if (input.dragFails > 0) {
    parts.push('fail');
    metrics.push({
      test: 'Drag & Hold',
      measurement: `${input.dragFails} caída(s) de ${dragTotal}`,
      status: 'fail',
    });
  } else {
    parts.push('pass');
    metrics.push({ test: 'Drag & Hold', measurement: `${input.dragPasses} recorrido(s) OK`, status: 'pass' });
  }

  const wheelTotal = input.wheelUp + input.wheelDown;
  if (wheelTotal === 0) {
    parts.push('warn');
    metrics.push({ test: 'Estabilidad de scroll', measurement: 'sin probar', status: 'warn' });
  } else if (input.wheelUp === 0 || input.wheelDown === 0) {
    parts.push('warn');
    metrics.push({
      test: 'Estabilidad de scroll',
      measurement: `solo ${input.wheelUp > 0 ? 'UP' : 'DOWN'} (${wheelTotal})`,
      status: 'warn',
    });
  } else if (wheelTotal < 20 && input.invertedEvents > 0) {
    parts.push('warn');
    metrics.push({
      test: 'Estabilidad de scroll',
      measurement: `${wheelTotal} eventos, muestra insuficiente`,
      status: 'warn',
    });
  } else {
    const stability = scrollStability(input.wheelUp, input.wheelDown, input.invertedEvents);
    if (stability > 95) {
      parts.push('pass');
      metrics.push({ test: 'Estabilidad de scroll', measurement: `${stability}% estable`, status: 'pass' });
    } else if (stability >= 85) {
      parts.push('warn');
      metrics.push({
        test: 'Estabilidad de scroll',
        measurement: `${stability}% · ${input.invertedEvents} inversión(es)`,
        status: 'warn',
      });
    } else {
      parts.push('fail');
      metrics.push({
        test: 'Estabilidad de scroll',
        measurement: `${stability}% · encoder defectuoso`,
        status: 'fail',
      });
    }
  }

  if (input.selectionAttempts === 0) {
    parts.push('warn');
    metrics.push({ test: 'Selección de texto', measurement: 'sin probar', status: 'warn' });
  } else if (input.selectionDrops > 0) {
    parts.push('fail');
    metrics.push({
      test: 'Selección de texto',
      measurement: `${input.selectionDrops} caída(s) con botón presionado`,
      status: 'fail',
    });
  } else {
    parts.push('pass');
    metrics.push({
      test: 'Selección de texto',
      measurement: `${input.selectionAttempts} arrastre(s) sin cortes`,
      status: 'pass',
    });
  }

  return { verdict: combineVerdicts(parts), metrics };
}
