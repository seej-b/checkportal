import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Type } from 'lucide-react';
import { useLogger } from '@/shared/hooks/useLogger';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';

interface TextSelectionDragTestProps {
  onResult?: (info: { drops: number }) => void;
}

/** Gracia inicial: el mousedown suele limpiar la selección previa. */
const GRACE_MS = 200;

export function TextSelectionDragTest({ onResult }: TextSelectionDragTestProps): JSX.Element {
  const { log } = useLogger('mouse-textselect');
  const [dragging, setDragging] = useState(false);
  const [drops, setDrops] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [selectedChars, setSelectedChars] = useState(0);

  const draggingRef = useRef(false);
  const hadTextRef = useRef(false);
  const countedRef = useRef(false);
  const dropsAttemptRef = useRef(0);
  const startRef = useRef(0);
  const resultRef = useRef(onResult);
  resultRef.current = onResult;
  const logRef = useRef(log);
  logRef.current = log;

  const onSelChange = useCallback((): void => {
    if (!draggingRef.current) return;
    const text = window.getSelection()?.toString() ?? '';
    setSelectedChars(text.length);
    if (text !== '') {
      if (!hadTextRef.current) {
        hadTextRef.current = true;
        if (!countedRef.current) {
          countedRef.current = true;
          setAttempts((n) => n + 1);
        }
      }
      return;
    }
    // Selección vacía con el botón aún presionado: caída real solo fuera de la gracia inicial.
    if (hadTextRef.current && Date.now() - startRef.current > GRACE_MS) {
      hadTextRef.current = false;
      dropsAttemptRef.current += 1;
      setDrops((n) => n + 1);
      logRef.current('error', 'Fallo de Micro-switch por Selección Interrumpida: el texto se deseleccionó antes de soltar el botón.');
    }
  }, []);

  const onMove = useCallback((e: globalThis.MouseEvent): void => {
    if (!draggingRef.current || (e.buttons & 1) !== 1) return;
    setSelectedChars(window.getSelection()?.toString().length ?? 0);
  }, []);

  const onUp = useCallback((): void => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    setSelectedChars(window.getSelection()?.toString().length ?? 0);
    if (countedRef.current) resultRef.current?.({ drops: dropsAttemptRef.current });
    document.removeEventListener('selectionchange', onSelChange);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  }, [onSelChange, onMove]);

  useEffect(
    () => () => {
      document.removeEventListener('selectionchange', onSelChange);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    },
    [onSelChange, onMove, onUp],
  );

  const onDown = (e: MouseEvent<HTMLDivElement>): void => {
    if (e.button !== 0 || draggingRef.current) return;
    draggingRef.current = true;
    hadTextRef.current = false;
    countedRef.current = false;
    dropsAttemptRef.current = 0;
    startRef.current = Date.now();
    setDragging(true);
    document.addEventListener('selectionchange', onSelChange);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const badge =
    drops > 0
      ? { verdict: 'fail' as const, label: `${drops} caída(s)` }
      : attempts > 0
        ? { verdict: 'pass' as const, label: 'Selección estable' }
        : dragging
          ? { verdict: 'testing' as const, label: 'Arrastrando…' }
          : { verdict: 'idle' as const, label: 'En espera' };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Type size={16} aria-hidden="true" />
          Selección de texto real
        </h3>
        <StatusBadge verdict={badge.verdict} label={badge.label} />
      </div>
      <p className="text-xs text-zinc-400">
        Mantén presionado el clic izquierdo y selecciona este texto arrastrando de la primera a la última palabra.
      </p>
      <div
        onMouseDown={onDown}
        className="mt-3 cursor-text select-text space-y-2 rounded-lg border border-zinc-700 bg-zinc-900 p-4 text-sm leading-relaxed text-zinc-200"
        role="application"
        aria-label="Zona de selección de texto"
      >
        <p>
          El técnico de IT recibe el ratón reportado por doble clic involuntario al trabajar en hojas de cálculo.
          Antes de darlo de baja, verifica cada micro-switch, arrastra bloques sin soltar y gira la rueda en ambas
          direcciones sobre la zona de captura.
        </p>
        <p>
          Si al seleccionar este párrafo el resaltado se cae antes de soltar el botón izquierdo, el micro-switch
          está inestable y el periférico debe marcarse como defectuoso en el inventario de Snipe-IT sin dudarlo.
        </p>
        <p>
          Una selección limpia de principio a fin, sin cortes ni saltos del sensor, confirma un ratón sano listo
          para volver al puesto del usuario final con total garantía de diagnóstico.
        </p>
      </div>
      <p className="mt-1 text-[11px] text-zinc-500" aria-live="polite">
        Intentos: {attempts} · Caídas: {drops} · Seleccionados: {selectedChars} caracteres
      </p>
    </div>
  );
}
