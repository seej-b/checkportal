import { useCallback, useEffect, useRef, useState } from 'react';
import { useLogger } from '@/shared/hooks/useLogger';
import { formatVidPid } from '@/features/core-devices/types';

export type HidDeviceKind = 'keyboard' | 'mouse';

export interface TypedHidDevice {
  id: string;
  label: string;
  vendorId: number;
  productId: number;
  vidPid: string;
}

export type DescriptorStatus = 'unknown' | 'valid' | 'unrecognized';

export interface UseTypedHidDeviceResult {
  hidSupported: boolean;
  device: TypedHidDevice | null;
  isRequesting: boolean;
  descriptorStatus: DescriptorStatus;
  descriptorAttempts: number;
  descriptorFailures: number;
  bind: () => Promise<void>;
  refresh: () => Promise<void>;
  retry: () => Promise<void>;
}

interface HidCollectionInfo {
  readonly usagePage: number;
  readonly usage: number;
}

interface HidDeviceFull {
  readonly vendorId: number;
  readonly productId: number;
  readonly productName: string;
  readonly collections: readonly HidCollectionInfo[];
}

interface HidFilter {
  usagePage?: number;
  usage?: number;
}

interface HidManagerFull {
  getDevices: () => Promise<HidDeviceFull[]>;
  requestDevice: (opts: { filters: HidFilter[] }) => Promise<HidDeviceFull[]>;
  addEventListener: (type: 'connect' | 'disconnect', listener: () => void) => void;
  removeEventListener: (type: 'connect' | 'disconnect', listener: () => void) => void;
}

const USAGE_PAGE_GENERIC_DESKTOP = 0x01;
const USAGE_BY_KIND: Record<HidDeviceKind, readonly number[]> = {
  keyboard: [0x06],
  mouse: [0x02, 0x01],
};

function getHid(): HidManagerFull | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as unknown as { hid?: HidManagerFull };
  return nav.hid ?? null;
}

function matches(device: HidDeviceFull, kind: HidDeviceKind): boolean {
  const usages = USAGE_BY_KIND[kind];
  return device.collections.some(
    (c) => c.usagePage === USAGE_PAGE_GENERIC_DESKTOP && usages.includes(c.usage),
  );
}

function toSummary(device: HidDeviceFull, kind: HidDeviceKind): TypedHidDevice {
  return {
    id: `${kind}-${device.vendorId}-${device.productId}-${device.productName}`,
    label: device.productName !== '' ? device.productName : `Dispositivo HID (${kind})`,
    vendorId: device.vendorId,
    productId: device.productId,
    vidPid: formatVidPid(device.vendorId, device.productId),
  };
}

export const DESCRIPTOR_FAIL_MESSAGE =
  'Error de hardware USB: Dispositivo no reconocido / Fallo en lectura de descriptor (Device Descriptor Request Failed)';

function isZeroId(device: HidDeviceFull): boolean {
  return device.vendorId === 0 && device.productId === 0;
}

function isUserCancellation(err: unknown): boolean {
  return err instanceof DOMException && (err.name === 'NotFoundError' || err.name === 'AbortError');
}

export function useTypedHidDevice(kind: HidDeviceKind): UseTypedHidDeviceResult {
  const { log } = useLogger('hid-bind');
  const [device, setDevice] = useState<TypedHidDevice | null>(null);
  const [isRequesting, setIsRequesting] = useState(false);
  const [descriptorStatus, setDescriptorStatus] = useState<DescriptorStatus>('unknown');
  const [descriptorAttempts, setDescriptorAttempts] = useState(0);
  const [descriptorFailures, setDescriptorFailures] = useState(0);
  const hadDeviceRef = useRef(false);
  const attemptsRef = useRef(0);

  const hid = getHid();
  const hidSupported = hid !== null;

  const refresh = useCallback(async (): Promise<void> => {
    const manager = getHid();
    if (manager === null) return;
    try {
      const list = await manager.getDevices();
      if (list.some(isZeroId)) {
        setDescriptorFailures((n) => n + 1);
        setDescriptorStatus('unrecognized');
        log('error', `${DESCRIPTOR_FAIL_MESSAGE} [${kind.toUpperCase()}].`);
      }
      const found = list.find((d) => matches(d, kind) && !isZeroId(d)) ?? null;
      if (found !== null) {
        if (!hadDeviceRef.current) {
          hadDeviceRef.current = true;
          log('success', `Identidad ${kind} recuperada: ${found.productName || kind} (VID:PID ${formatVidPid(found.vendorId, found.productId)}).`);
        }
        setDevice(toSummary(found, kind));
        setDescriptorStatus('valid');
      } else if (!list.some(isZeroId)) {
        hadDeviceRef.current = false;
        setDevice(null);
      }
    } catch {
      // Lectura silenciosa: el banner de sesión ya informa desconexiones.
    }
  }, [kind, log]);

  const bind = useCallback(async (): Promise<void> => {
    const manager = getHid();
    if (manager === null) {
      log('warn', 'WebHID no soportado. Usa Chrome/Edge en HTTPS o localhost.');
      return;
    }
    setIsRequesting(true);
    try {
      const filters = USAGE_BY_KIND[kind].map((usage) => ({ usagePage: USAGE_PAGE_GENERIC_DESKTOP, usage }));
      const granted = await manager.requestDevice({ filters });
      const found = granted.find((d) => matches(d, kind)) ?? granted[0] ?? null;
      if (found === null) {
        log('info', 'Selección HID cancelada por el usuario.');
      } else if (isZeroId(found)) {
        setDescriptorFailures((n) => n + 1);
        setDescriptorStatus('unrecognized');
        log('error', `${DESCRIPTOR_FAIL_MESSAGE} [${kind.toUpperCase()}].`);
      } else {
        hadDeviceRef.current = true;
        setDevice(toSummary(found, kind));
        setDescriptorStatus('valid');
        log('success', `HID vinculado: ${found.productName || kind} (VID:PID ${formatVidPid(found.vendorId, found.productId)}).`);
      }
    } catch (err: unknown) {
      if (isUserCancellation(err)) {
        log('info', 'Vinculación HID cancelada o sin dispositivos coincidentes.');
      } else {
        setDescriptorFailures((n) => n + 1);
        log('error', `${DESCRIPTOR_FAIL_MESSAGE} [${kind.toUpperCase()}].`);
      }
    } finally {
      setIsRequesting(false);
    }
  }, [kind, log]);

  const retry = useCallback(async (): Promise<void> => {
    attemptsRef.current += 1;
    setDescriptorAttempts(attemptsRef.current);
    log('info', `Reintentando lectura de descriptor USB (intento ${attemptsRef.current}/3). Mueve o reconecta el cable.`);
    await refresh();
  }, [log, refresh]);

  useEffect(() => {
    let manager: HidManagerFull | null = null;
    try {
      manager = getHid();
    } catch {
      log('error', 'No se pudo acceder a WebHID.');
      return;
    }
    if (manager === null) return;
    const hid = manager;
    void refresh();
    const onChange = (): void => {
      void refresh();
    };
    try {
      hid.addEventListener('connect', onChange);
      hid.addEventListener('disconnect', onChange);
    } catch {
      log('error', 'No se pudo suscribir a eventos HID.');
      return;
    }
    return () => {
      try {
        hid.removeEventListener('connect', onChange);
        hid.removeEventListener('disconnect', onChange);
      } catch {
        // Limpieza best-effort al desmontar.
      }
    };
  }, [refresh, log]);

  return { hidSupported, device, isRequesting, descriptorStatus, descriptorAttempts, descriptorFailures, bind, refresh, retry };
}
