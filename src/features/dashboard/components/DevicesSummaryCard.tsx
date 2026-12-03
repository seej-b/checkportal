import { Link } from 'react-router-dom';
import { Cpu } from 'lucide-react';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';

interface DevicesSummaryCardProps {
  audioCount: number;
  videoCount: number;
  hidCount: number;
  usbCount: number;
  total: number;
  lastChangeAt: string | null;
  isSupported: boolean;
}

export function DevicesSummaryCard({
  audioCount,
  videoCount,
  hidCount,
  usbCount,
  total,
  lastChangeAt,
  isSupported,
}: DevicesSummaryCardProps): JSX.Element {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Cpu size={16} aria-hidden="true" />
          Dispositivos conectados
        </h3>
        <StatusBadge verdict={isSupported ? 'pass' : 'warn'} label={isSupported ? `${total} total` : 'No soportado'} />
      </div>
      <dl className="grid grid-cols-4 gap-2 text-center">
        {[
          { label: 'Audio', value: audioCount },
          { label: 'Video', value: videoCount },
          { label: 'HID', value: hidCount },
          { label: 'USB', value: usbCount },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-lg border border-zinc-800 bg-zinc-950 p-2">
            <dt className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</dt>
            <dd className="font-mono text-xl font-bold text-zinc-100" aria-live="polite">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
        <span aria-live="polite">
          {lastChangeAt !== null ? `Último cambio: ${lastChangeAt}` : 'Sin cambios registrados'}
        </span>
        <Link to="/dispositivos" className="text-sky-300 hover:text-sky-200 hover:underline">
          Ver detalle →
        </Link>
      </div>
    </div>
  );
}
