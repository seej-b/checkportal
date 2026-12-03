import { useCallback, useEffect, useRef, useState } from 'react';
import { useLogger } from '@/shared/hooks/useLogger';
import { nowTime } from '@/shared/lib/time';

export type DeviceSessionStatus = 'ready' | 'diagnosing' | 'disconnected';

export interface UseDeviceSessionResult {
  status: DeviceSessionStatus;
  /** Se incrementa con cada dispositivo nuevo: los módulos limpian historial al cambiar. */
  generation: number;
  disconnects: number;
  lastEventAt: string | null;
  lastEventLabel: string | null;
  beginDiagnosis: () => void;
  finishDiagnosis: () => void;
  restartSession: () => void;
}

interface NavWithHidUsb {
  hid?: { addEventListener: (t: string, f: () => void) => void; removeEventListener: (t: string, f: () => void) => void };
  usb?: { addEventListener: (t: string, f: () => void) => void; removeEventListener: (t: string, f: () => void) => void };
}

export function useDeviceSession(module: string): UseDeviceSessionResult {
  const { log } = useLogger('device-session');
  const [status, setStatus] = useState<DeviceSessionStatus>('ready');
  const [generation, setGeneration] = useState(0);
  const [disconnects, setDisconnects] = useState(0);
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);
  const [lastEventLabel, setLastEventLabel] = useState<string | null>(null);

  const statusRef = useRef<DeviceSessionStatus>('ready');
  statusRef.current = status;
  const logRef = useRef(log);
  logRef.current = log;
  const moduleRef = useRef(module);
  moduleRef.current = module;

  const beginDiagnosis = useCallback(() => {
    setStatus((s) => {
      if (s === 'disconnected') return s;
      return 'diagnosing';
    });
  }, []);

  const finishDiagnosis = useCallback(() => {
    setStatus((s) => (s === 'disconnected' ? s : 'ready'));
    logRef.current('info', `Diagnóstico ${moduleRef.current} finalizado por el técnico.`);
  }, []);

  const restartSession = useCallback(() => {
    setGeneration((g) => g + 1);
    setStatus('diagnosing');
    logRef.current('info', 'Nuevo ciclo aislado: historial y contadores reiniciados.');
  }, []);

  useEffect(() => {
    const stamp = (): string => nowTime();

    const onDisconnect = (kind: string): void => {
      const at = stamp();
      setLastEventAt(at);
      setLastEventLabel(kind);
      setDisconnects((n) => n + 1);
      if (statusRef.current === 'diagnosing') {
        setStatus('disconnected');
        logRef.current(
          'warn',
          `Dispositivo desconectado (${kind}) durante la prueba. Sesión pausada: conecte otro periférico o reinicie.`,
        );
      } else {
        logRef.current('info', `Desconexión ${kind} fuera de prueba activa.`);
      }
    };

    const onConnect = (kind: string): void => {
      const at = stamp();
      setLastEventAt(at);
      setLastEventLabel(kind);
      setGeneration((g) => g + 1);
      setStatus('diagnosing');
      logRef.current('success', `Nuevo dispositivo (${kind}): historial limpio, ciclo aislado iniciado.`);
    };

    const onMediaChange = (): void => onDisconnect('devicechange');
    const onHidDown = (): void => onDisconnect('HID');
    const onHidUp = (): void => onConnect('HID');
    const onUsbDown = (): void => onDisconnect('USB');
    const onUsbUp = (): void => onConnect('USB');

    const md = navigator.mediaDevices;
    const nav = navigator as unknown as NavWithHidUsb;
    try {
      md?.addEventListener('devicechange', onMediaChange);
      nav.hid?.addEventListener('disconnect', onHidDown);
      nav.hid?.addEventListener('connect', onHidUp);
      nav.usb?.addEventListener('disconnect', onUsbDown);
      nav.usb?.addEventListener('connect', onUsbUp);
    } catch {
      logRef.current('error', 'No se pudo suscribir a eventos hot-plug (devicechange/HID/USB).');
    }

    return () => {
      try {
        md?.removeEventListener('devicechange', onMediaChange);
        nav.hid?.removeEventListener('disconnect', onHidDown);
        nav.hid?.removeEventListener('connect', onHidUp);
        nav.usb?.removeEventListener('disconnect', onUsbDown);
        nav.usb?.removeEventListener('connect', onUsbUp);
      } catch {
        // Limpieza best-effort al desmontar.
      }
    };
  }, []);

  return { status, generation, disconnects, lastEventAt, lastEventLabel, beginDiagnosis, finishDiagnosis, restartSession };
}
