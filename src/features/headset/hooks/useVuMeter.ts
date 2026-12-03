import { useCallback, useEffect, useRef, useState } from 'react';
import { useLogger } from '@/shared/hooks/useLogger';
import { createAudioContext } from '@/shared/lib/audio';

export interface UseVuMeterResult {
  level: number;
  isActive: boolean;
  isMuted: boolean;
  start: () => Promise<void>;
  stop: () => void;
}

const MUTE_THRESHOLD = 2;

export function useVuMeter(): UseVuMeterResult {
  const { log } = useLogger('headset-mic');
  const [level, setLevel] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const activeRef = useRef(false);

  const cleanup = useCallback(() => {
    activeRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (ctxRef.current !== null) {
      void ctxRef.current.close().catch(() => undefined);
      ctxRef.current = null;
    }
    if (streamRef.current !== null) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    cleanup();
    setIsActive(false);
    setLevel(0);
    log('info', 'Captura de micrófono detenida.');
  }, [cleanup, log]);

  const start = useCallback(async (): Promise<void> => {
    if (activeRef.current) return;
    if (navigator.mediaDevices?.getUserMedia === undefined) {
      log('error', 'getUserMedia no soportado en este navegador.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const ctx = createAudioContext();
      if (ctx === null) {
        stream.getTracks().forEach((t) => t.stop());
        log('error', 'Web Audio API no disponible.');
        return;
      }
      if (ctx.state === 'suspended') await ctx.resume();

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);

      streamRef.current = stream;
      ctxRef.current = ctx;
      activeRef.current = true;
      setIsActive(true);
      log('success', 'Micrófono activo. Habla para ver el vúmetro.');

      const tick = (): void => {
        if (!activeRef.current) return;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) {
          const byte = data[i] ?? 128;
          const v = (byte - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        setLevel(Math.min(100, Math.round(rms * 100 * 2.2)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      log('error', 'Permiso de micrófono denegado o sin micrófono conectado.');
    }
  }, [log]);

  useEffect(() => cleanup, [cleanup]);

  return { level, isActive, isMuted: level < MUTE_THRESHOLD, start, stop };
}
