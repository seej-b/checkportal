import { useCallback, useEffect, useRef, useState } from 'react';
import { useLogger } from '@/shared/hooks/useLogger';
import { nowTime } from '@/shared/lib/time';

export interface UseDevicesResult {
  audioInputs: MediaDeviceInfo[];
  audioOutputs: MediaDeviceInfo[];
  videoInputs: MediaDeviceInfo[];
  deviceCount: number;
  lastChangeAt: string | null;
  isSupported: boolean;
  hasLabels: boolean;
  refresh: () => Promise<void>;
  requestPermissions: () => Promise<boolean>;
}

function splitDevices(devices: MediaDeviceInfo[]): {
  audioInputs: MediaDeviceInfo[];
  audioOutputs: MediaDeviceInfo[];
  videoInputs: MediaDeviceInfo[];
} {
  return {
    audioInputs: devices.filter((d) => d.kind === 'audioinput'),
    audioOutputs: devices.filter((d) => d.kind === 'audiooutput'),
    videoInputs: devices.filter((d) => d.kind === 'videoinput'),
  };
}

export function useDevices(): UseDevicesResult {
  const { log } = useLogger('core-devices');
  const [audioInputs, setAudioInputs] = useState<MediaDeviceInfo[]>([]);
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);
  const [videoInputs, setVideoInputs] = useState<MediaDeviceInfo[]>([]);
  const [lastChangeAt, setLastChangeAt] = useState<string | null>(null);
  const countRef = useRef(0);
  const logRef = useRef(log);
  logRef.current = log;

  const isSupported =
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices !== undefined &&
    typeof navigator.mediaDevices.enumerateDevices === 'function';

  const applySnapshot = useCallback((devices: MediaDeviceInfo[], source: 'init' | 'change' | 'manual') => {
    const { audioInputs: ai, audioOutputs: ao, videoInputs: vi } = splitDevices(devices);
    const prev = countRef.current;
    const next = devices.length;
    countRef.current = next;
    setAudioInputs(ai);
    setAudioOutputs(ao);
    setVideoInputs(vi);

    if (source === 'change') {
      const stamp = nowTime();
      setLastChangeAt(stamp);
      if (next !== prev) {
        const direction = next > prev ? 'conectado' : 'desconectado';
        logRef.current('warn', `Dispositivo ${direction} detectado (${prev} → ${next}). Posible falso contacto si fue al mover el cable.`);
      } else {
        logRef.current('info', `Cambio de dispositivo sin variación de conteo (${next}).`);
      }
    }
  }, []);

  const refresh = useCallback(async (): Promise<void> => {
    if (!isSupported) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      applySnapshot(devices, 'manual');
      logRef.current('info', `Inventario actualizado: ${devices.length} dispositivos multimedia.`);
    } catch {
      logRef.current('error', 'No se pudo enumerar dispositivos multimedia.');
    }
  }, [applySnapshot, isSupported]);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      logRef.current('error', 'MediaDevices no soportado en este navegador.');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      stream.getTracks().forEach((t) => t.stop());
      await refresh();
      logRef.current('success', 'Permiso de micrófono concedido. Etiquetas desbloqueadas.');
      return true;
    } catch {
      logRef.current('error', 'Permiso de micrófono denegado. Las etiquetas seguirán vacías.');
      return false;
    }
  }, [isSupported, refresh]);

  useEffect(() => {
    if (!isSupported) {
      logRef.current('warn', 'MediaDevices no disponible. Usa Chrome/Edge en contexto seguro.');
      return;
    }
    let cancelled = false;

    void navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => {
        if (!cancelled) applySnapshot(devices, 'init');
      })
      .catch(() => {
        if (!cancelled) logRef.current('error', 'Fallo inicial al enumerar dispositivos.');
      });

    const onChange = (): void => {
      void navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          if (!cancelled) applySnapshot(devices, 'change');
        })
        .catch(() => {
          if (!cancelled) logRef.current('error', 'Fallo al re-enumerar tras devicechange.');
        });
    };

    navigator.mediaDevices.addEventListener('devicechange', onChange);
    return () => {
      cancelled = true;
      navigator.mediaDevices.removeEventListener('devicechange', onChange);
    };
  }, [applySnapshot, isSupported]);

  const deviceCount = audioInputs.length + audioOutputs.length + videoInputs.length;
  const hasLabels = [...audioInputs, ...audioOutputs, ...videoInputs].some((d) => d.label !== '');

  return {
    audioInputs,
    audioOutputs,
    videoInputs,
    deviceCount,
    lastChangeAt,
    isSupported,
    hasLabels,
    refresh,
    requestPermissions,
  };
}
