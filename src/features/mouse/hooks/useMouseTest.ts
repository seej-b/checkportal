import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLogger } from '@/shared/hooks/useLogger';
import { nowTime } from '@/shared/lib/time';
import { DOUBLE_CLICK_THRESHOLD_MS, type MouseButtonId, type UseMouseTestResult } from '../types';

function toButtonId(button: number): MouseButtonId | null {
  if (button === 0) return 'left';
  if (button === 1) return 'middle';
  if (button === 2) return 'right';
  if (button === 3) return 'm4';
  if (button === 4) return 'm5';
  return null;
}

const EMPTY: Record<MouseButtonId, number> = { left: 0, middle: 0, right: 0, m4: 0, m5: 0 };

const BUTTON_NAMES: Record<number, string> = {
  0: 'Clic Izquierdo (B0)',
  1: 'Clic Central (B1)',
  2: 'Clic Derecho (B2)',
  3: 'Botón M4 (B3)',
  4: 'Botón M5 (B4)',
};

function buttonName(button: number): string {
  return BUTTON_NAMES[button] ?? `Botón desconocido (B${button})`;
}

export function useMouseTest(): UseMouseTestResult {
  const { log } = useLogger('mouse');
  const [counts, setCounts] = useState<Record<MouseButtonId, number>>({ ...EMPTY });
  const [tested, setTested] = useState<ReadonlySet<MouseButtonId>>(new Set());
  const [lastIntervalMs, setLastIntervalMs] = useState<number | null>(null);
  const [doubleClickFaults, setDoubleClickFaults] = useState(0);
  const [lastFaultAt, setLastFaultAt] = useState<string | null>(null);
  const [wheelUp, setWheelUp] = useState(0);
  const [wheelDown, setWheelDown] = useState(0);
  const [lastWheelDelta, setLastWheelDelta] = useState<number | null>(null);
  const [moveDistance, setMoveDistance] = useState(0);
  const [invertedEvents, setInvertedEvents] = useState(0);

  const lastAtRef = useRef<number | null>(null);
  const lastBtnRef = useRef<MouseButtonId | null>(null);
  const gestureDirRef = useRef<'up' | 'down' | null>(null);
  const gestureOppRef = useRef(0);
  const logRef = useRef(log);
  logRef.current = log;

  const registerClick = useCallback((button: number): void => {
    const id = toButtonId(button);
    if (id === null) return;
    const now = Date.now();
    const prevAt = lastAtRef.current;
    const prevBtn = lastBtnRef.current;
    lastAtRef.current = now;
    lastBtnRef.current = id;

    setCounts((c) => ({ ...c, [id]: c[id] + 1 }));
    setTested((t) => {
      if (t.has(id)) return t;
      const next = new Set(t);
      next.add(id);
      logRef.current('success', `Botón ${id} OK.`);
      return next;
    });

    if (prevAt !== null && prevBtn === id) {
      const interval = now - prevAt;
      setLastIntervalMs(interval);
      if (interval < DOUBLE_CLICK_THRESHOLD_MS) {
        const stamp = nowTime();
        setDoubleClickFaults((n) => n + 1);
        setLastFaultAt(stamp);
        logRef.current(
          'error',
          `DOBLE CLIC accidental en ${id}: ${interval} ms (<${DOUBLE_CLICK_THRESHOLD_MS} ms). Micro-switch defectuoso.`,
        );
      }
    }
  }, []);

  const registerWheel = useCallback((deltaY: number): void => {
    if (deltaY === 0) return;
    setLastWheelDelta(deltaY);
    if (deltaY < 0) setWheelUp((n) => n + 1);
    else setWheelDown((n) => n + 1);
  }, []);

  /**
   * Versión con antirruido para gestos continuos: un pulso opuesto aislado
   * (aceleración del navegador/touchpad) se ignora; solo 2+ opuestos
   * consecutivos cuentan como inversión de hardware.
   */
  const registerScrollGesture = useCallback(
    (deltaY: number): void => {
      if (deltaY === 0) return;
      registerWheel(deltaY);
      const dir = deltaY < 0 ? 'up' : 'down';
      const prev = gestureDirRef.current;
      if (prev === null || prev === dir) {
        gestureDirRef.current = dir;
        gestureOppRef.current = 0;
        return;
      }
      gestureOppRef.current += 1;
      if (gestureOppRef.current === 2) {
        gestureDirRef.current = dir;
        gestureOppRef.current = 0;
        setInvertedEvents((n) => n + 1);
        logRef.current(
          'warn',
          'Inversión de Dirección Detectada: 2 impulsos opuestos consecutivos. Posible encoder defectuoso.',
        );
      }
    },
    [registerWheel],
  );

  const attemptClick = useCallback(
    (button: number, expected: number): boolean => {
      if (button !== expected) {
        logRef.current('warn', `Se presionó ${buttonName(button)} en la casilla de ${buttonName(expected)}.`);
        return false;
      }
      registerClick(button);
      return true;
    },
    [registerClick],
  );

  const reset = useCallback(() => {
    lastAtRef.current = null;
    lastBtnRef.current = null;
    gestureDirRef.current = null;
    gestureOppRef.current = 0;
    setCounts({ ...EMPTY });
    setTested(new Set());
    setLastIntervalMs(null);
    setDoubleClickFaults(0);
    setLastFaultAt(null);
    setWheelUp(0);
    setWheelDown(0);
    setLastWheelDelta(null);
    setMoveDistance(0);
    setInvertedEvents(0);
    logRef.current('info', 'Prueba de mouse reiniciada.');
  }, []);

  const isTested = useCallback((id: MouseButtonId): boolean => tested.has(id), [tested]);

  useEffect(() => {
    const onMove = (e: PointerEvent): void => {
      const d = Math.abs(e.movementX) + Math.abs(e.movementY);
      if (d > 0 && d < 500) setMoveDistance((m) => m + d);
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const totalClicks = useMemo(
    () => counts.left + counts.middle + counts.right + counts.m4 + counts.m5,
    [counts],
  );

  const totalScroll = wheelUp + wheelDown;
  const stabilityPct = totalScroll === 0 ? 100 : Math.round((1 - invertedEvents / totalScroll) * 100);

  return {
    counts,
    tested,
    totalClicks,
    lastIntervalMs,
    doubleClickFaults,
    lastFaultAt,
    wheelUp,
    wheelDown,
    lastWheelDelta,
    moveDistance,
    scrollUpEvents: wheelUp,
    scrollDownEvents: wheelDown,
    invertedEvents,
    stabilityPct,
    registerClick,
    attemptClick,
    registerWheel,
    registerScrollGesture,
    reset,
    isTested,
  };
}
