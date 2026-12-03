import { DeviceList } from '../components/DeviceList';
import { CableStabilityMonitor } from '../components/CableStabilityMonitor';

export function DevicesPage(): JSX.Element {
  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-lg font-bold">Reconocimiento de hardware</h2>
        <p className="text-sm text-zinc-400">
          Audio/video en tiempo real (devicechange) + HID/USB con VID:PID. Mueve el cable durante el monitoreo para
          detectar falso contacto.
        </p>
      </header>
      <DeviceList />
      <CableStabilityMonitor durationSec={15} />
    </div>
  );
}
