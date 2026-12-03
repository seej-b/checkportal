import { useCallback, useEffect, useState } from 'react';
import { useLogger } from '@/shared/hooks/useLogger';
import { formatVidPid } from '../types';

/** Tipados mínimos para WebHID / WebUSB sin depender de lib externa. */

interface HidDeviceLike {
  readonly productId: number;
  readonly vendorId: number;
  readonly productName: string;
}

interface HidManager {
  getDevices: () => Promise<HidDeviceLike[]>;
  requestDevice: (opts: { filters: Array<Record<string, number>> }) => Promise<HidDeviceLike[]>;
  addEventListener: (type: 'connect' | 'disconnect', listener: () => void) => void;
  removeEventListener: (type: 'connect' | 'disconnect', listener: () => void) => void;
}

interface UsbDeviceLike {
  readonly productId: number;
  readonly vendorId: number;
  readonly manufacturerName?: string;
  readonly productName?: string;
}

interface UsbManager {
  getDevices: () => Promise<UsbDeviceLike[]>;
  requestDevice: (opts: { filters: Array<Record<string, number>> }) => Promise<UsbDeviceLike>;
  addEventListener: (type: 'connect' | 'disconnect', listener: () => void) => void;
  removeEventListener: (type: 'connect' | 'disconnect', listener: () => void) => void;
}

interface NavigatorWithHidUsb extends Navigator {
  readonly hid?: HidManager;
  readonly usb?: UsbManager;
}

function getNavigator(): NavigatorWithHidUsb | null {
  if (typeof navigator === 'undefined') return null;
  return navigator as unknown as NavigatorWithHidUsb;
}

export interface HidSummary {
  id: string;
  label: string;
  vendorId: number;
  productId: number;
  vidPid: string;
}

export interface UsbSummary {
  id: string;
  label: string;
  vendorId: number;
  productId: number;
  vidPid: string;
  manufacturer?: string;
}

export interface UseHidUsbResult {
  hidSupported: boolean;
  usbSupported: boolean;
  hidDevices: HidSummary[];
  usbDevices: UsbSummary[];
  isRequesting: boolean;
  refresh: () => Promise<void>;
  requestHid: () => Promise<void>;
  requestUsb: () => Promise<void>;
}

function toHidSummary(d: HidDeviceLike, index: number): HidSummary {
  return {
    id: `hid-${d.vendorId}-${d.productId}-${index}`,
    label: d.productName || 'Dispositivo HID sin nombre',
    vendorId: d.vendorId,
    productId: d.productId,
    vidPid: formatVidPid(d.vendorId, d.productId),
  };
}

function toUsbSummary(d: UsbDeviceLike, index: number): UsbSummary {
  return {
    id: `usb-${d.vendorId}-${d.productId}-${index}`,
    label: d.productName || d.manufacturerName || 'Dispositivo USB sin nombre',
    vendorId: d.vendorId,
    productId: d.productId,
    vidPid: formatVidPid(d.vendorId, d.productId),
    manufacturer: d.manufacturerName,
  };
}

/** VID:PID 0x0000 = descriptor ilegible o dispositivo no reconocido por el SO. */
export function isUnrecognizedId(vendorId: number, productId: number): boolean {
  return vendorId === 0 && productId === 0;
}

export const DESCRIPTOR_FAIL_MESSAGE =
  'Error de hardware USB: Dispositivo no reconocido / Fallo en lectura de descriptor (Device Descriptor Request Failed)';

/** Cancelación del usuario (sin error de hardware): NotFoundError / AbortError. */
function isUserCancellation(err: unknown): boolean {
  return err instanceof DOMException && (err.name === 'NotFoundError' || err.name === 'AbortError');
}

export function useHidUsb(): UseHidUsbResult {
  const { log } = useLogger('hid-usb');
  const [hidDevices, setHidDevices] = useState<HidSummary[]>([]);
  const [usbDevices, setUsbDevices] = useState<UsbSummary[]>([]);
  const [isRequesting, setIsRequesting] = useState(false);

  const nav = getNavigator();
  const hidSupported = nav?.hid !== undefined;
  const usbSupported = nav?.usb !== undefined;

  const refresh = useCallback(async (): Promise<void> => {
    const n = getNavigator();
    if (n === null) return;
    try {
      if (n.hid !== undefined) {
        const list = await n.hid.getDevices();
        setHidDevices(list.map(toHidSummary));
        if (list.some((d) => isUnrecognizedId(d.vendorId, d.productId))) {
          log('error', `${DESCRIPTOR_FAIL_MESSAGE} [HID].`);
        }
      }
      if (n.usb !== undefined) {
        const list = await n.usb.getDevices();
        setUsbDevices(list.map(toUsbSummary));
        if (list.some((d) => isUnrecognizedId(d.vendorId, d.productId))) {
          log('error', `${DESCRIPTOR_FAIL_MESSAGE} [USB].`);
        }
      }
    } catch {
      log('error', 'No se pudieron leer los dispositivos HID/USB autorizados.');
    }
  }, [log]);

  const requestHid = useCallback(async (): Promise<void> => {
    const n = getNavigator();
    if (n?.hid === undefined) {
      log('warn', 'WebHID no soportado. Usa Chrome/Edge en HTTPS o localhost.');
      return;
    }
    setIsRequesting(true);
    try {
      const granted = await n.hid.requestDevice({ filters: [] });
      setHidDevices(granted.map(toHidSummary));
      if (granted.length > 0) {
        if (granted.some((d) => isUnrecognizedId(d.vendorId, d.productId))) {
          log('error', `${DESCRIPTOR_FAIL_MESSAGE} [HID].`);
        } else {
          log('success', `HID autorizado: ${granted.length} dispositivo(s). VID:PID visibles.`);
        }
      } else {
        log('info', 'Selección HID cancelada por el usuario.');
      }
    } catch (err: unknown) {
      if (isUserCancellation(err)) log('info', 'Selección HID cancelada por el usuario.');
      else log('error', `${DESCRIPTOR_FAIL_MESSAGE} [HID].`);
    } finally {
      setIsRequesting(false);
    }
  }, [log]);

  const requestUsb = useCallback(async (): Promise<void> => {
    const n = getNavigator();
    if (n?.usb === undefined) {
      log('warn', 'WebUSB no soportado. Usa Chrome/Edge en HTTPS o localhost.');
      return;
    }
    setIsRequesting(true);
    try {
      const granted = await n.usb.requestDevice({ filters: [] });
      setUsbDevices([toUsbSummary(granted, 0)]);
      if (isUnrecognizedId(granted.vendorId, granted.productId)) {
        log('error', `${DESCRIPTOR_FAIL_MESSAGE} [USB].`);
      } else {
        log('success', `USB autorizado: ${granted.productName ?? 'dispositivo'}.`);
      }
    } catch (err: unknown) {
      if (isUserCancellation(err)) log('info', 'Selección USB cancelada por el usuario.');
      else log('error', `${DESCRIPTOR_FAIL_MESSAGE} [USB].`);
    } finally {
      setIsRequesting(false);
    }
  }, [log]);

  useEffect(() => {
    const n = getNavigator();
    if (n === null) return;
    void refresh();

    const onHidChange = (): void => {
      log('warn', 'Cambio HID detectado (connect/disconnect). Revisa cable.');
      void refresh();
    };
    const onUsbChange = (): void => {
      log('warn', 'Cambio USB detectado (connect/disconnect). Revisa cable.');
      void refresh();
    };

    try {
      n.hid?.addEventListener('connect', onHidChange);
      n.hid?.addEventListener('disconnect', onHidChange);
      n.usb?.addEventListener('connect', onUsbChange);
      n.usb?.addEventListener('disconnect', onUsbChange);
    } catch {
      log('error', 'No se pudo suscribir a eventos HID/USB.');
    }
    return () => {
      n.hid?.removeEventListener('connect', onHidChange);
      n.hid?.removeEventListener('disconnect', onHidChange);
      n.usb?.removeEventListener('connect', onUsbChange);
      n.usb?.removeEventListener('disconnect', onUsbChange);
    };
  }, [log, refresh]);

  return { hidSupported, usbSupported, hidDevices, usbDevices, isRequesting, refresh, requestHid, requestUsb };
}
