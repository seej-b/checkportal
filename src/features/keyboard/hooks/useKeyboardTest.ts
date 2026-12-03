import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLogger } from '@/shared/hooks/useLogger';
import { nowTime } from '@/shared/lib/time';
import { TOTAL_KEYS } from '../data/key-layout';
import type { KeyVisualState, UseKeyboardTestResult } from '../types';

const STUCK_MS = 5000;
const REPEAT_LIMIT = 30;
/**
 * v0.7.2 — Lista estricta de teclas protegidas, interceptadas en fase de captura
 * SOLO mientras vive este hook (ruta /teclados). F1–F12 no abren ayuda, no recargan
 * ni cambian foco; Meta/Alt/Tab/Menú/Escape/Space tampoco. Nunca se aplica dentro
 * del textarea de tipeo libre ni inputs.
 */
const PROTECTED_KEYS: readonly string[] = [
  'F1',
  'F2',
  'F3',
  'F4',
  'F5',
  'F6',
  'F7',
  'F8',
  'F9',
  'F10',
  'F11',
  'F12',
  'Tab',
  'Space',
  'MetaLeft',
  'MetaRight',
  'AltLeft',
  'AltRight',
  'ContextMenu',
  'Escape',
];

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'TEXTAREA' || tag === 'INPUT' || target.isContentEditable;
}

/** Resuelve el código físico con respaldo para Meta sin `code` (raro). */
function resolveCode(e: KeyboardEvent): string {
  if (e.code !== '') return e.code;
  if (e.key === 'Meta') return 'MetaLeft';
  return e.key;
}

export function useKeyboardTest(): UseKeyboardTestResult {
  const { log } = useLogger('keyboard');
  const [pressed, setPressed] = useState<ReadonlySet<string>>(new Set());
  const [tested, setTested] = useState<ReadonlySet<string>>(new Set());
  const [stuck, setStuck] = useState<readonly string[]>([]);
  const [rolloverMax, setRolloverMax] = useState(0);
  const [cableEvents, setCableEvents] = useState(0);
  const [lastCableAt, setLastCableAt] = useState<string | null>(null);

  const pressedAtRef = useRef(new Map<string, number>());
  const repeatsRef = useRef(new Map<string, number>());
  const stuckRef = useRef(new Set<string>());
  const logRef = useRef(log);
  logRef.current = log;

  const markStuck = useCallback((code: string, reason: string) => {
    if (stuckRef.current.has(code)) return;
    stuckRef.current.add(code);
    setStuck([...stuckRef.current]);
    logRef.current('error', `Tecla pegada: ${code} (${reason}). Revisa switch/membrana.`);
  }, []);

  const unmarkStuck = useCallback((code: string) => {
    if (!stuckRef.current.has(code)) return;
    stuckRef.current.delete(code);
    setStuck([...stuckRef.current]);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const code = resolveCode(e);
      // Bloqueo estricto en captura: fuera de editables, ninguna tecla protegida
      // ejecuta su acción por defecto (ayuda, recarga, foco, menús).
      if (PROTECTED_KEYS.includes(code) && !isEditableTarget(e.target)) {
        e.preventDefault();
        e.stopPropagation();
      }
      const now = Date.now();

      if (e.repeat) {
        const count = (repeatsRef.current.get(code) ?? 0) + 1;
        repeatsRef.current.set(code, count);
        if (count === REPEAT_LIMIT) markStuck(code, `repetición x${count} sin soltar`);
        return;
      }

      const firstPress = !pressedAtRef.current.has(code);
      pressedAtRef.current.set(code, now);
      repeatsRef.current.set(code, 0);

      setPressed((prev) => {
        if (prev.has(code)) return prev;
        const next = new Set(prev);
        next.add(code);
        setRolloverMax((m) => Math.max(m, next.size));
        return next;
      });

      setTested((prev) => {
        if (prev.has(code)) return prev;
        const next = new Set(prev);
        next.add(code);
        logRef.current('success', `Tecla ${code} OK (${next.size} probadas).`);
        return next;
      });

      if (firstPress) {
        window.setTimeout(() => {
          const since = pressedAtRef.current.get(code);
          if (since !== undefined && Date.now() - since >= STUCK_MS) {
            markStuck(code, `sin keyup en ${STUCK_MS / 1000}s`);
          }
        }, STUCK_MS + 50);
      }
    };

    const onKeyUp = (e: KeyboardEvent): void => {
      const code = resolveCode(e);
      pressedAtRef.current.delete(code);
      repeatsRef.current.delete(code);
      unmarkStuck(code);
      setPressed((prev) => {
        if (!prev.has(code)) return prev;
        const next = new Set(prev);
        next.delete(code);
        return next;
      });
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp);
    // Bloquea menú contextual (tecla Menú / Shift+F10) fuera del textarea.
    const onContextMenu = (e: MouseEvent): void => {
      if (!isEditableTarget(e.target)) e.preventDefault();
    };
    window.addEventListener('contextmenu', onContextMenu);
    logRef.current('info', 'Prueba de teclado activa. Pulsa cada tecla una vez.');
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('contextmenu', onContextMenu);
    };
  }, [markStuck, unmarkStuck]);

  useEffect(() => {
    const onCable = (): void => {
      const stamp = nowTime();
      setCableEvents((n) => n + 1);
      setLastCableAt(stamp);
      logRef.current('warn', 'Intermitencia durante prueba de teclado. Si movías el cable: falso contacto.');
    };
    const md = navigator.mediaDevices;
    md?.addEventListener('devicechange', onCable);
    const nav = navigator as unknown as {
      hid?: { addEventListener: (t: string, f: () => void) => void; removeEventListener: (t: string, f: () => void) => void };
      usb?: { addEventListener: (t: string, f: () => void) => void; removeEventListener: (t: string, f: () => void) => void };
    };
    nav.hid?.addEventListener('disconnect', onCable);
    nav.usb?.addEventListener('disconnect', onCable);
    return () => {
      md?.removeEventListener('devicechange', onCable);
      nav.hid?.removeEventListener('disconnect', onCable);
      nav.usb?.removeEventListener('disconnect', onCable);
    };
  }, []);

  const reset = useCallback(() => {
    pressedAtRef.current.clear();
    repeatsRef.current.clear();
    stuckRef.current.clear();
    setPressed(new Set());
    setTested(new Set());
    setStuck([]);
    setRolloverMax(0);
    setCableEvents(0);
    setLastCableAt(null);
    logRef.current('info', 'Prueba de teclado reiniciada.');
  }, []);

  const stateOf = useCallback(
    (code: string): KeyVisualState => {
      if (stuck.includes(code)) return 'stuck';
      if (pressed.has(code)) return 'pressed';
      if (tested.has(code)) return 'tested';
      return 'untested';
    },
    [pressed, stuck, tested],
  );

  const memo = useMemo<UseKeyboardTestResult>(
    () => ({
      pressed,
      tested,
      stuck,
      rolloverCurrent: pressed.size,
      rolloverMax,
      cableEvents,
      lastCableAt,
      totalKeys: TOTAL_KEYS,
      testedCount: tested.size,
      pendingCount: Math.max(0, TOTAL_KEYS - tested.size),
      reset,
      stateOf,
    }),
    [pressed, tested, stuck, rolloverMax, cableEvents, lastCableAt, reset, stateOf],
  );

  return memo;
}
