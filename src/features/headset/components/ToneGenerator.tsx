import { useEffect, useRef } from 'react';
import { ArrowLeftRight, Volume1, Volume2 } from 'lucide-react';
import { useAudioTest } from '../hooks/useAudioTest';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';

export function ToneGenerator({
  onChannelTested,
}: {
  onChannelTested?: (channel: 'left' | 'right') => void;
} = {}): JSX.Element {
  const { playing, stereoSupported, playLeft, playRight, playAlternate } = useAudioTest();
  const prevPlayingRef = useRef(playing);
  const callbackRef = useRef(onChannelTested);
  callbackRef.current = onChannelTested;

  useEffect(() => {
    const prev = prevPlayingRef.current;
    prevPlayingRef.current = playing;
    if (playing !== null || prev === null) return;
    if (prev === 'left') callbackRef.current?.('left');
    else if (prev === 'right') callbackRef.current?.('right');
    else if (prev === 'alternate') {
      callbackRef.current?.('left');
      callbackRef.current?.('right');
    }
  }, [playing]);

  const badge =
    playing === null
      ? { verdict: 'idle' as const, label: 'En espera' }
      : playing === 'alternate'
        ? { verdict: 'testing' as const, label: 'Barrido L → R' }
        : playing === 'left'
          ? { verdict: 'testing' as const, label: 'Sonando L' }
          : { verdict: 'testing' as const, label: 'Sonando R' };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Volume2 size={16} aria-hidden="true" />
          Altavoces · Tono L/R
        </h3>
        <StatusBadge verdict={badge.verdict} label={badge.label} />
      </div>
      <p className="text-xs text-zinc-400">
        Tono 440 Hz · 1.2 s por canal. Baja el volumen si usas la diadema puesta. Pregunta al usuario qué lado escucha.
      </p>
      {!stereoSupported && (
        <p role="note" className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-200">
          Este navegador no soporta paneo estéreo: el tono sonará en mono.
        </p>
      )}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={playLeft}
          aria-pressed={playing === 'left'}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-zinc-700 px-3 text-sm text-zinc-100 hover:bg-zinc-800"
        >
          <Volume1 size={15} aria-hidden="true" />L
        </button>
        <button
          type="button"
          onClick={playRight}
          aria-pressed={playing === 'right'}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-zinc-700 px-3 text-sm text-zinc-100 hover:bg-zinc-800"
        >
          <Volume1 size={15} aria-hidden="true" />R
        </button>
        <button
          type="button"
          onClick={playAlternate}
          aria-pressed={playing === 'alternate'}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-sky-500 bg-sky-600 px-3 text-sm font-medium text-white hover:bg-sky-500"
        >
          <ArrowLeftRight size={15} aria-hidden="true" />
          L → R
        </button>
      </div>
    </div>
  );
}
