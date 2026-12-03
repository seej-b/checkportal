export type DeviceCategory = 'audio' | 'video' | 'hid' | 'usb';

export interface ClassifiedDevice {
  id: string;
  label: string;
  category: DeviceCategory;
  kind: string;
  vendorId?: number;
  productId?: number;
  manufacturer?: string;
}

export interface CoreDevicesState {
  audioInputs: MediaDeviceInfo[];
  audioOutputs: MediaDeviceInfo[];
  videoInputs: MediaDeviceInfo[];
  lastChangeAt: string | null;
}

export type CableMonitorStatus = 'idle' | 'monitoring' | 'stable' | 'unstable';

export interface CableMonitorResult {
  status: CableMonitorStatus;
  disconnects: number;
  elapsedSec: number;
}

export function formatVidPid(vendorId: number, productId: number): string {
  const vid = vendorId.toString(16).padStart(4, '0').toUpperCase();
  const pid = productId.toString(16).padStart(4, '0').toUpperCase();
  return `${vid}:${pid}`;
}
