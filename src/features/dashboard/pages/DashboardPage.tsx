import { Link } from 'react-router-dom';
import { Cpu, Headphones, Keyboard, Mouse } from 'lucide-react';
import { TestCard } from '@/shared/components/Card/TestCard';
import { DevicesSummaryCard } from '../components/DevicesSummaryCard';
import { CableStabilityMonitor } from '@/features/core-devices/components/CableStabilityMonitor';
import { useDevices } from '@/features/core-devices/hooks/useDevices';
import { useHidUsb } from '@/features/core-devices/hooks/useHidUsb';

const MODULES = [
  {
    to: '/dispositivos',
    title: 'Core · Hardware',
    desc: 'Audio/Video en vivo, HID/USB con VID:PID y monitor de cable.',
    icon: Cpu,
  },
  { to: '/diademas', title: 'Diademas', desc: 'Vúmetro + MUTE, tonos L/R y baja Snipe-IT.', icon: Headphones },
  { to: '/teclados', title: 'Teclados', desc: 'Matriz ES, N-Key rollover, pegadas y tipeo.', icon: Keyboard },
  { to: '/ratones', title: 'Ratones', desc: 'Switches, doble clic <50 ms, drag, tracking y rueda.', icon: Mouse },
] as const;

export function DashboardPage(): JSX.Element {
  const { audioInputs, audioOutputs, videoInputs, lastChangeAt, isSupported } = useDevices();
  const { hidDevices, usbDevices } = useHidUsb();

  const audioCount = audioInputs.length + audioOutputs.length;
  const videoCount = videoInputs.length;
  const total = audioCount + videoCount + hidDevices.length + usbDevices.length;

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-lg font-bold">Panel de diagnóstico</h2>
        <p className="text-sm text-zinc-400">
          Estado en vivo del puesto IT. Todos los módulos están activos: elige uno o lanza el monitoreo rápido de cable.
        </p>
      </header>

      <DevicesSummaryCard
        audioCount={audioCount}
        videoCount={videoCount}
        hidCount={hidDevices.length}
        usbCount={usbDevices.length}
        total={total}
        lastChangeAt={lastChangeAt}
        isSupported={isSupported}
      />

      <CableStabilityMonitor durationSec={15} />

      <div className="grid gap-4 md:grid-cols-2">
        {MODULES.map(({ to, title, desc, icon: Icon }) => (
          <TestCard key={to} title={title} description={desc} verdict="pass" verdictLabel="Listo">
            <Link
              to={to}
              aria-label={`Abrir módulo ${title}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-700 px-4 text-sm text-zinc-200 hover:bg-zinc-800"
            >
              <Icon size={16} aria-hidden="true" />
              Abrir módulo
            </Link>
          </TestCard>
        ))}
      </div>
    </div>
  );
}
