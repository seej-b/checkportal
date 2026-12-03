import { useRef, useState, type PointerEvent } from 'react';
import { Brush, Eraser } from 'lucide-react';
import { useLogger } from '@/shared/hooks/useLogger';

const JUMP_PX = 60;

export function TrackingCanvas({
  onMetrics,
}: {
  onMetrics?: (m: { jumps: number; distance: number }) => void;
} = {}): JSX.Element {
  const { log } = useLogger('mouse-tracking');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const jumpsRef = useRef(0);
  const distanceRef = useRef(0);
  const metricsRef = useRef(onMetrics);
  metricsRef.current = onMetrics;
  const [jumps, setJumps] = useState(0);
  const [strokes, setStrokes] = useState(0);
  const [distance, setDistance] = useState(0);

  const posOf = (e: PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (canvas === null) return { x: 0, y: 0 };
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const ensureCtx = (): CanvasRenderingContext2D | null => {
    const canvas = canvasRef.current;
    if (canvas === null) return null;
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }
    return canvas.getContext('2d');
  };

  const onDown = (e: PointerEvent<HTMLCanvasElement>): void => {
    drawingRef.current = true;
    lastRef.current = posOf(e);
    setStrokes((n) => n + 1);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: PointerEvent<HTMLCanvasElement>): void => {
    if (!drawingRef.current) return;
    const ctx = ensureCtx();
    const prev = lastRef.current;
    const cur = posOf(e);
    lastRef.current = cur;
    if (ctx === null || prev === null) return;
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    const step = Math.hypot(dx, dy);
    distanceRef.current += step;
    setDistance((d) => d + step);
    if (step > JUMP_PX) {
      jumpsRef.current += 1;
      const next = jumpsRef.current;
      setJumps(next);
      if (next === 1 || next % 5 === 1) {
        log('warn', `Salto de sensor: ${Math.round(step)} px. Posible zona muerta o superficie irregular.`);
      }
    }
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(cur.x, cur.y);
    ctx.stroke();
  };

  const onUp = (): void => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastRef.current = null;
    metricsRef.current?.({ jumps: jumpsRef.current, distance: Math.round(distanceRef.current) });
  };

  const clear = (): void => {
    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    jumpsRef.current = 0;
    distanceRef.current = 0;
    setJumps(0);
    setStrokes(0);
    setDistance(0);
    log('info', 'Canvas de tracking limpiado.');
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Brush size={16} aria-hidden="true" />
          Tracking del sensor
        </h3>
        <button
          type="button"
          onClick={clear}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-700 px-3 text-xs text-zinc-200 hover:bg-zinc-800"
        >
          <Eraser size={14} aria-hidden="true" />
          Limpiar
        </button>
      </div>
      <p className="text-xs text-zinc-400">Dibuja círculos y líneas lentas/rápidas. Saltos &gt; {JUMP_PX} px = zona muerta.</p>
      <canvas
        ref={canvasRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="tracking-canvas mt-3 h-56 w-full rounded-lg border border-zinc-700 bg-zinc-900"
        role="img"
        aria-label={`Canvas de dibujo. Trazos ${strokes}, saltos ${jumps}, distancia ${Math.round(distance)} píxeles`}
      />
      <p className="mt-1 text-[11px] text-zinc-500" aria-live="polite">
        Trazos: {strokes} · Saltos: <span className={jumps > 0 ? 'text-amber-300' : ''}>{jumps}</span> · Distancia:{' '}
        {Math.round(distance)} px
      </p>
    </div>
  );
}
