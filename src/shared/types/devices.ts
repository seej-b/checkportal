export interface PeripheralDevice {
  kind: 'audioinput' | 'audiooutput' | 'hid' | 'usb' | 'keyboard' | 'mouse';
  label: string;
  deviceId?: string;
  vendorId?: number;
  productId?: number;
  manufacturer?: string;
}

export interface DeviceSnapshot {
  audioInputs: MediaDeviceInfo[];
  audioOutputs: MediaDeviceInfo[];
  hidCount: number;
  usbCount: number;
  updatedAt: string;
}
