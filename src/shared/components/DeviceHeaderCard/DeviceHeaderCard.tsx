import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, Cpu, Flag, Link2, RotateCcw, SkipForward } from 'lucide-react';
import { useDevices } from '@/features/core-devices/hooks/useDevices';
import { useTypedHidDevice, type HidDeviceKind } from '@/shared/hooks/useTypedHidDevice';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';
import type { DeviceSessionStatus } from '@/shared/hooks/useDeviceSession';

export type DeviceHeaderKind = 'audio' | 'keyboard' | 'mouse';

interface DeviceHeaderCardProps {
  moduleLabel: string;
  kind: DeviceHeaderKind;
  status: DeviceSessionStatus;
  onRestart: () => void;
  onFinish: () => void;
  onNext: () => void;
  onUsbError?: (snapshot: UsbErrorSnapshot) => void;
}

interface ShellProps {
  moduleLabel: string;
  name: string;
  subtext: string | null;
  vidPid: string;
  status: DeviceSessionStatus;
  bindButton: ReactNode;
  alertBadge?: ReactNode;
  onRestart: () => void;
  onFinish: () => void;
  onNext: () => void;
}

function DeviceHeaderShell({
  moduleLabel,
  name,
  subtext,
  vidPid,
  status,
  bindButton,
  alertBadge = null,
  onRestart,
  onFinish,
  onNext,
}: ShellProps): JSX.Element {
  const badge =
    status === 'disconnected'
      ? { verdict: 'fail' as const, label: 'Desconectado' }
      : status === 'diagnosing'
        ? { verdict: 'testing' as const, label: 'En diagnóstico' }
        : { verdict: 'pass' as const, label: 'Conectado · Listo' };

  return (
    <section aria-label={`Dispositivo en prueba: ${moduleLabel}`} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{moduleLabel}</p>
          <h2 className="mt-0.5 flex items-center gap-2 truncate text-base font-bold text-zinc-100">
            <Cpu size={17} aria-hidden="true" className="shrink-0 text-sky-300" />
            <span className="truncate">{name}</span>
          </h2>
          {subtext !== null && <p className="mt-0.5 text-xs text-zinc-400">{subtext}</p>}
          <p className="mt-1 font-mono text-[11px] text-zinc-400">
            VID:PID <span className="text-emerald-300">{vidPid}</span>
          </p>
          {bindButton}
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <StatusBadge verdict={badge.verdict} label={badge.label} />
          {alertBadge}
        </div>
      </div>

      {status === 'disconnected' && (
        <p role="alert" className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          Dispositivo desconectado. Conecte otro periférico o reinicie la prueba para comenzar un diagnóstico limpio.
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Control de ciclo de diagnóstico">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-700 px-4 text-sm text-zinc-200 hover:bg-zinc-800"
        >
          <RotateCcw size={15} aria-hidden="true" />
          Reiniciar prueba actual
        </button>
        <button
          type="button"
          onClick={onFinish}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-4 text-sm text-emerald-200 hover:bg-emerald-600/30"
        >
          <Flag size={15} aria-hidden="true" />
          Finalizar diagnóstico
        </button>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-sky-500 bg-sky-600 px-4 text-sm font-medium text-white hover:bg-sky-500"
        >
          <SkipForward size={15} aria-hidden="true" />
          Siguiente dispositivo
        </button>
      </div>
    </section>
  );
}

function AudioHeader(props: Omit<ShellProps, 'name' | 'subtext' | 'vidPid' | 'bindButton'>): JSX.Element {
  const { audioInputs, audioOutputs } = useDevices();
  const label = audioInputs[0]?.label ?? audioOutputs[0]?.label ?? '';
  return (
    <DeviceHeaderShell
      {...props}
      name={label !== '' ? label : 'Sin identificar — activa el micrófono para ver el nombre'}
      subtext="Micrófonos y altavoces vía MediaDevices"
      vidPid="—"
      bindButton={null}
    />
  );
}

export interface UsbErrorSnapshot {
  attempts: number;
  failures: number;
  hasValidIdentity: boolean;
  validLabel: string | null;
  validVidPid: string | null;
  descriptorStatus: 'unknown' | 'valid' | 'unrecognized';
}

function TypedHeader(
  props: Omit<ShellProps, 'name' | 'subtext' | 'vidPid' | 'bindButton'> & {
    kind: HidDeviceKind;
    fallbackName: string;
    fallbackSubtext: string;
    onUsbError?: (snapshot: UsbErrorSnapshot) => void;
  },
): JSX.Element {
  const { kind, fallbackName, fallbackSubtext, onUsbError, ...shell } = props;
  const { hidSupported, device, isRequesting, bind, descriptorStatus, descriptorAttempts, descriptorFailures, retry } =
    useTypedHidDevice(kind);

  const snapshotRef = useRef(onUsbError);
  snapshotRef.current = onUsbError;
  useEffect(() => {
    snapshotRef.current?.({
      attempts: descriptorAttempts,
      failures: descriptorFailures,
      hasValidIdentity: device !== null,
      validLabel: device?.label ?? null,
      validVidPid: device?.vidPid ?? null,
      descriptorStatus,
    });
  }, [descriptorAttempts, descriptorFailures, device, descriptorStatus]);

  const unrecognized = descriptorStatus === 'unrecognized';

  const bindButton = (
    <span className="mt-2 flex flex-wrap gap-2">
      {hidSupported && (
        <button
          type="button"
          onClick={() => void bind()}
          disabled={isRequesting}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-700 px-3 text-xs text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
        >
          <Link2 size={14} aria-hidden="true" />
          {isRequesting ? 'Vinculando…' : 'Vincular HID (Nombre Real)'}
        </button>
      )}
      {unrecognized && (
        <button
          type="button"
          onClick={() => void retry()}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 text-xs text-amber-200 hover:bg-amber-500/25"
        >
          <AlertTriangle size={14} aria-hidden="true" />
          Reintentar lectura de Descriptor USB
        </button>
      )}
    </span>
  );

  return (
    <DeviceHeaderShell
      {...shell}
      name={device?.label ?? fallbackName}
      subtext={
        unrecognized
          ? 'Reintenta la lectura o mueve el cable. Tras 3 fallos sin identidad se recomienda baja.'
          : device !== null
            ? null
            : fallbackSubtext
      }
      vidPid={device?.vidPid ?? '—'}
      bindButton={hidSupported || unrecognized ? bindButton : null}
      alertBadge={
        unrecognized ? (
          <span
            role="alert"
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/50 bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-200"
          >
            <AlertTriangle size={13} aria-hidden="true" />
            USB No Reconocido (Fallo de Descriptor)
          </span>
        ) : null
      }
    />
  );
}

export function DeviceHeaderCard({ kind, onUsbError, ...shell }: DeviceHeaderCardProps): JSX.Element {
  if (kind === 'audio') return <AudioHeader {...shell} />;
  if (kind === 'keyboard') {
    return (
      <TypedHeader
        {...shell}
        kind="keyboard"
        fallbackName="Teclado Estándar USB / PS2"
        fallbackSubtext="Escuchando pulsaciones físicas..."
        onUsbError={onUsbError}
      />
    );
  }
  return (
    <TypedHeader
      {...shell}
      kind="mouse"
      fallbackName="Ratón Óptico / Dispositivo Señalador"
      fallbackSubtext="Escuchando eventos de movimiento y clics..."
      onUsbError={onUsbError}
    />
  );
}
