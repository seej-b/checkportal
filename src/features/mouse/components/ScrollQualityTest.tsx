import { useEffect, useRef, useState, type WheelEvent } from 'react';
import { AlertTriangle, Gauge } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

interface ScrollQualityTestProps {
  up: number;
  down: number;
  inverted: number;
  stability: number;
  registerScrollGesture: (deltaY: number) => void;
}

const MESSAGES = [
  ['Soporte', '¿El mouse se congela al arrastrar?'],
  ['Técnico', 'Probemos switches, drag y encoder.'],
  ['Soporte', 'El usuario reporta doble clic solo.'],
  ['Técnico', 'Medimos intervalos <50 ms exactos.'],
  ['Soporte', 'La rueda a veces se regresa sola.'],
  ['Técnico', 'Gira continuo: detectamos inversiones.'],
  ['Soporte', '¿Cobertura de teclas al 100%?'],
  ['Técnico', 'Matriz ES + N-Key rollover en vivo.'],
  ['Soporte', 'La diadema mete ruido en mute.'],
  ['Técnico', 'Vúmetro <2% valida el botón MUTE.'],
  ['Soporte', '¿Cable con falso contacto?'],
  ['Técnico', 'Monitor global 15 s por categoría.'],
  ['Soporte', 'HID sin nombre en el equipo.'],
  ['Técnico', 'Vinculamos HID para VID:PID real.'],
  ['Soporte', 'Snipe-IT pide la baja del lote.'],
  ['Técnico', 'Adjuntamos veredicto + logs al checkout.'],
  ['Soporte', 'Sensor con saltos en bordes.'],
  ['Técnico', 'Canvas >60 px marca zona muerta.'],
  ['Soporte', 'Cierro ticket si todo da APTO.'],
  ['Técnico', 'Veredicto objetivo, sin falsos positivos.'],
] as const;

export function ScrollQualityTest({ up, down, inverted, stability, registerScrollGesture }: ScrollQualityTestProps): JSX.Element {
  const [flash, setFlash] = useState(false);
  const prevInvertedRef = useRef(inverted);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (inverted > prevInvertedRef.current) {
      prevInvertedRef.current = inverted;
      setFlash(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setFlash(false), 1500);
    }
  }, [inverted]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const onWheel = (e: WheelEvent<HTMLDivElement>): void => {
    registerScrollGesture(e.deltaY);
  };

  const total = up + down;
  const bar = total === 0 ? 0 : stability;
  const tone = total === 0 ? 'idle' as const : stability > 95 ? 'pass' as const : stability >= 85 ? 'warn' as const : 'fail' as const;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Gauge size={16} aria-hidden="true" />
          Calidad y Estabilidad de Scroll (Prueba de Encoder)
        </h3>
        {flash && (
          <span
            role="alert"
            className="inline-flex animate-pulse items-center gap-1.5 rounded-full border border-rose-500/50 bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-200"
          >
            <AlertTriangle size={13} aria-hidden="true" />
            Inversión de Dirección Detectada
          </span>
        )}
      </div>
      <p className="text-xs text-zinc-400">
        Gira la rueda continuamente en una sola dirección. Si el contenido salta o se regresa solo, el sistema
        registrará el fallo de hardware.
      </p>

      <div
        onWheel={onWheel}
        className="mt-3 h-56 space-y-2 overflow-y-auto overscroll-contain rounded-lg border border-zinc-700 bg-zinc-900 p-3"
        role="application"
        aria-label={`Simulador de chat. Eventos arriba ${up}, abajo ${down}, inversiones ${inverted}`}
      >
        {MESSAGES.map(([from, text], i) => (
          <div key={i} className={cn('max-w-[85%] rounded-lg px-3 py-1.5 text-xs', i % 2 === 0 ? 'bg-zinc-800 text-zinc-200' : 'ml-auto bg-sky-600/30 text-sky-100')}>
            <p className="font-semibold">{from}</p>
            <p>{text}</p>
          </div>
        ))}
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={bar}
        aria-label={`Estabilidad de scroll ${bar} por ciento`}
        className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-800"
      >
        <div
          className={cn('h-full', tone === 'pass' ? 'bg-emerald-500' : tone === 'warn' ? 'bg-amber-400' : tone === 'fail' ? 'bg-rose-500' : 'bg-zinc-700')}
          style={{ width: `${bar}%` }}
        />
      </div>
      <p className="mt-1 text-[11px] text-zinc-500" aria-live="polite">
        Estabilidad: {total === 0 ? '—' : `${stability}%`} · UP {up} / DOWN {down} · Inversiones: {inverted}
      </p>
    </div>
  );
}
