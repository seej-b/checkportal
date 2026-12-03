import { Mic, MonitorDot, RefreshCw, Speaker, Usb, Video } from 'lucide-react';
import { useDevices } from '../hooks/useDevices';
import { useHidUsb } from '../hooks/useHidUsb';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';
import { EmptyState } from '@/shared/components/EmptyState';
import type { Verdict } from '@/shared/types/common';

function shortId(id: string): string {
  if (id.length <= 12) return id;
  return `${id.slice(0, 6)}…${id.slice(-4)}`;
}

export function DeviceList(): JSX.Element {
  const {
    audioInputs,
    audioOutputs,
    videoInputs,
    deviceCount,
    lastChangeAt,
    isSupported,
    hasLabels,
    refresh,
    requestPermissions,
  } = useDevices();
  const { hidSupported, usbSupported, hidDevices, usbDevices, isRequesting, requestHid, requestUsb } = useHidUsb();

  const totalHidUsb = hidDevices.length + usbDevices.length;
  const verdict: Verdict = !isSupported ? 'warn' : deviceCount + totalHidUsb > 0 ? 'pass' : 'idle';
  const verdictLabel = !isSupported
    ? 'No soportado'
    : deviceCount + totalHidUsb > 0
      ? `${deviceCount + totalHidUsb} detectados`
      : 'Sin dispositivos';

  if (!isSupported) {
    return (
      <EmptyState
        title="MediaDevices no disponible"
        description="Usa Chrome o Edge actualizado en HTTPS o localhost para listar periféricos."
        icon={<MonitorDot size={24} aria-hidden="true" />}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge verdict={verdict} label={verdictLabel} />
        {lastChangeAt !== null && (
          <span className="text-[11px] text-zinc-500">Último cambio: {lastChangeAt}</span>
        )}
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-700 px-3 text-xs text-zinc-200 hover:bg-zinc-800"
        >
          <RefreshCw size={14} aria-hidden="true" />
          Actualizar
        </button>
        {!hasLabels && (
          <button
            type="button"
            onClick={() => void requestPermissions()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-600/20 px-3 text-xs text-sky-200 hover:bg-sky-600/30"
          >
            <Mic size={14} aria-hidden="true" />
            Desbloquear etiquetas
          </button>
        )}
      </div>

      {!hasLabels && (
        <p role="note" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          Las etiquetas están vacías hasta conceder permiso de micrófono. Es comportamiento normal del navegador.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-label="Entradas de audio" className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
          <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Mic size={14} aria-hidden="true" /> Entradas ({audioInputs.length})
          </h3>
          {audioInputs.length === 0 ? (
            <p className="text-xs text-zinc-600">Sin micrófonos detectados.</p>
          ) : (
            <ul className="space-y-1.5">
              {audioInputs.map((d) => (
                <li key={d.deviceId} className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs">
                  <p className="font-medium text-zinc-100">{d.label || 'Micrófono sin etiqueta'}</p>
                  <p className="font-mono text-[11px] text-zinc-500">id:{shortId(d.deviceId)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Salidas de audio" className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
          <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Speaker size={14} aria-hidden="true" /> Salidas ({audioOutputs.length})
          </h3>
          {audioOutputs.length === 0 ? (
            <p className="text-xs text-zinc-600">Sin altavoces/diademas detectados.</p>
          ) : (
            <ul className="space-y-1.5">
              {audioOutputs.map((d) => (
                <li key={d.deviceId} className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs">
                  <p className="font-medium text-zinc-100">{d.label || 'Salida sin etiqueta'}</p>
                  <p className="font-mono text-[11px] text-zinc-500">id:{shortId(d.deviceId)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Cámaras" className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
          <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Video size={14} aria-hidden="true" /> Video ({videoInputs.length})
          </h3>
          {videoInputs.length === 0 ? (
            <p className="text-xs text-zinc-600">Sin cámaras. Normal en puestos call center.</p>
          ) : (
            <ul className="space-y-1.5">
              {videoInputs.map((d) => (
                <li key={d.deviceId} className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs">
                  <p className="font-medium text-zinc-100">{d.label || 'Cámara sin etiqueta'}</p>
                  <p className="font-mono text-[11px] text-zinc-500">id:{shortId(d.deviceId)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="HID y USB" className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
          <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Usb size={14} aria-hidden="true" /> HID ({hidDevices.length}) · USB ({usbDevices.length})
          </h3>
          <div className="mb-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => void requestHid()}
              disabled={!hidSupported || isRequesting}
              className="rounded-lg border border-zinc-700 px-2.5 py-1.5 text-[11px] text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
            >
              {hidSupported ? 'Conectar HID' : 'HID no soportado'}
            </button>
            <button
              type="button"
              onClick={() => void requestUsb()}
              disabled={!usbSupported || isRequesting}
              className="rounded-lg border border-zinc-700 px-2.5 py-1.5 text-[11px] text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
            >
              {usbSupported ? 'Conectar USB' : 'USB no soportado'}
            </button>
          </div>
          {hidDevices.length === 0 && usbDevices.length === 0 ? (
            <p className="text-xs text-zinc-600">
              Sin dispositivos HID/USB autorizados. Pulsa “Conectar” y elige el periférico para ver su VID:PID.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {hidDevices.map((d) => (
                <li key={d.id} className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs">
                  <p className="font-medium text-zinc-100">{d.label}</p>
                  <p className="font-mono text-[11px] text-emerald-300">HID · VID:PID {d.vidPid}</p>
                </li>
              ))}
              {usbDevices.map((d) => (
                <li key={d.id} className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs">
                  <p className="font-medium text-zinc-100">{d.label}</p>
                  <p className="font-mono text-[11px] text-emerald-300">
                    USB · VID:PID {d.vidPid}
                    {d.manufacturer !== undefined && d.manufacturer !== '' && ` · ${d.manufacturer}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
