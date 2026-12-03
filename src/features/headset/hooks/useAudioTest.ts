import { useCallback, useEffect, useRef, useState } from 'react';
import { useLogger } from '@/shared/hooks/useLogger';
import { createAudioContext } from '@/shared/lib/audio';

export type StereoTest = 'left' | 'right' | 'alternate' | null;

export interface UseAudioTestResult {
  playing: StereoTest;
  stereoSupported: boolean;
  playLeft: () => void;
  playRight: () => void;
  playAlternate: () => void;
}

const TONE_HZ = 440;
const TONE_SEC = 1.2;
const TONE_GAIN = 0.15;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function useAudioTest(): UseAudioTestResult {
  const { log } = useLogger('headset-speaker');
  const [playing, setPlaying] = useState<StereoTest>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timersRef = useRef<number[]>([]);

  const stereoSupported =
    typeof window !== 'undefined' &&
    typeof (window as unknown as { StereoPannerNode?: unknown }).StereoPannerNode !== 'undefined';

  const ensureCtx = useCallback(async (): Promise<AudioContext | null> => {
    if (ctxRef.current !== null) {
      if (ctxRef.current.state === 'suspended') await ctxRef.current.resume();
      return ctxRef.current;
    }
    const ctx = createAudioContext();
    if (ctx === null) {
      log('error', 'Web Audio API no disponible.');
      return null;
    }
    if (ctx.state === 'suspended') await ctx.resume();
    ctxRef.current = ctx;
    return ctx;
  }, [log]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      if (ctxRef.current !== null) {
        void ctxRef.current.close().catch(() => undefined);
        ctxRef.current = null;
      }
    };
  }, []);

  const playPan = useCallback(
    async (pan: number, label: string): Promise<void> => {
      const ctx = await ensureCtx();
      if (ctx === null) return;
      try {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = TONE_HZ;
        const gain = ctx.createGain();
        gain.gain.value = TONE_GAIN;

        if (stereoSupported && typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner();
          panner.pan.value = pan;
          osc.connect(gain);
          gain.connect(panner);
          panner.connect(ctx.destination);
        } else {
          osc.connect(gain);
          gain.connect(ctx.destination);
          log('warn', 'StereoPanner no soportado: tono en mono (ambos canales).');
        }
        osc.start();
        osc.stop(ctx.currentTime + TONE_SEC);
        log('info', `Tono ${label} (${TONE_HZ} Hz, ${TONE_SEC}s).`);
      } catch {
        log('error', 'Fallo al generar el tono.');
      }
    },
    [ensureCtx, log, stereoSupported],
  );

  const playLeft = useCallback(() => {
    clearTimers();
    setPlaying('left');
    void playPan(-1, 'izquierdo').finally(() => {
      const t = window.setTimeout(() => setPlaying(null), TONE_SEC * 1000);
      timersRef.current.push(t);
    });
  }, [clearTimers, playPan]);

  const playRight = useCallback(() => {
    clearTimers();
    setPlaying('right');
    void playPan(1, 'derecho').finally(() => {
      const t = window.setTimeout(() => setPlaying(null), TONE_SEC * 1000);
      timersRef.current.push(t);
    });
  }, [clearTimers, playPan]);

  const playAlternate = useCallback(() => {
    clearTimers();
    setPlaying('alternate');
    log('info', 'Barrido estéreo L → R iniciado.');
    void (async () => {
      await playPan(-1, 'izquierdo (barrido)');
      await delay(TONE_SEC * 1000 + 250);
      await playPan(1, 'derecho (barrido)');
      await delay(TONE_SEC * 1000);
      setPlaying(null);
      log('success', 'Barrido L → R completado. ¿Se escucharon ambos lados?');
    })();
  }, [clearTimers, log, playPan]);

  return { playing, stereoSupported, playLeft, playRight, playAlternate };
}
