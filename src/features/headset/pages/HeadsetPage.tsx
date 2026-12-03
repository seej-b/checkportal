import { useCallback, useContext, useEffect, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { VuMeter } from '../components/VuMeter';
import { ToneGenerator } from '../components/ToneGenerator';
import { evaluateHeadset } from '../headsetEvaluator';
import { logEvaluation } from '@/shared/lib/evaluator';
import { CableStabilityMonitor } from '@/features/core-devices/components/CableStabilityMonitor';
import { LogContext } from '@/app/providers/LogProvider';
import { useLogger } from '@/shared/hooks/useLogger';
import { useDeviceSession } from '@/shared/hooks/useDeviceSession';
import { StatusBadge } from '@/shared/components/Badge/StatusBadge';
import { DeviceHeaderCard } from '@/shared/components/DeviceHeaderCard/DeviceHeaderCard';
import { DiagnosticSummaryCard } from '@/shared/components/DiagnosticSummaryCard/DiagnosticSummaryCard';
import type { BajaBrand } from '../types';

const BRANDS: Array<{ key: BajaBrand; label: string }> = [
  { key: 'logitech', label: 'Logitech' },
  { key: 'jabra', label: 'Jabra' },
  { key: 'plantronics', label: 'Plantronics' },
  { key: 'genericas', label: 'Genéricas' },
];

interface BajaApiResponse {
  ok: boolean;
  message: string;
}

function isBajaResponse(value: unknown): value is BajaApiResponse {
  if (typeof value !== 'object' || value === null) return false;
  const rec = value as Record<string, unknown>;
  return typeof rec.ok === 'boolean' && typeof rec.message === 'string';
}

export function HeadsetPage(): JSX.Element {
  const { exportText } = useContext(LogContext);
  const { log } = useLogger('snipe-it');
  const session = useDeviceSession('diademas');
  const [brand, setBrand] = useState<BajaBrand>('logitech');
  const [armed, setArmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<BajaApiResponse | null>(null);
  const [apiState, setApiState] = useState<'unknown' | 'checking' | 'online' | 'offline'>('unknown');
  const [peak, setPeak] = useState(0);
  const [muteResult, setMuteResult] = useState<boolean | null>(null);
  const [channels, setChannels] = useState({ left: false, right: false });
  const [cableCuts, setCableCuts] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const apiBase: string = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';

  // Nuevo dispositivo → ciclo aislado: métricas limpias y componentes remontados.
  useEffect(() => {
    if (session.generation === 0) return;
    setPeak(0);
    setMuteResult(null);
    setChannels({ left: false, right: false });
    setCableCuts(null);
    setResult(null);
    setArmed(false);
    setFinished(false);
  }, [session.generation]);

  useEffect(() => {
    if ((peak > 0 || channels.left || channels.right) && session.status === 'ready') {
      session.beginDiagnosis();
    }
  }, [peak, channels, session]);

  const evalResult = evaluateHeadset({
    maxLevel: peak,
    mutePassed: muteResult,
    leftTested: channels.left,
    rightTested: channels.right,
    cableCuts,
  });

  const attachVerdict = useCallback(() => {
    logEvaluation(log, 'Veredicto diadema', evalResult);
  }, [evalResult, log]);

  // Verificación on-demand: solo al pulsarla o al iniciar una baja. Sin polling,
  // para no generar ruido ECONNREFUSED en desarrollo si el backend está apagado.
  const checkApi = useCallback(async (): Promise<boolean> => {
    setApiState('checking');
    try {
      const res = await fetch(`${apiBase}/api/health`, { cache: 'no-store' });
      const online = res.ok;
      setApiState(online ? 'online' : 'offline');
      return online;
    } catch {
      setApiState('offline');
      return false;
    }
  }, [apiBase]);

  const sendBaja = async (): Promise<void> => {
    setSending(true);
    setResult(null);
    try {
      const res = await fetch(`${apiBase}/api/baja`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brandKey: brand, diagnosticLogs: exportText() }),
      });
      const parsed: unknown = await res.json().catch(() => null);
      if (!isBajaResponse(parsed)) {
        const failure: BajaApiResponse = { ok: false, message: 'Respuesta inesperada del servidor.' };
        setResult(failure);
        log('error', 'Baja Snipe-IT: respuesta no válida.');
        return;
      }
      setResult(parsed);
      if (parsed.ok) log('success', `Baja registrada: ${parsed.message}`);
      else log('error', `Baja rechazada: ${parsed.message}`);
    } catch {
      const failure: BajaApiResponse = { ok: false, message: 'Error de red contactando /api/baja.' };
      setResult(failure);
      log('error', 'Baja Snipe-IT: fallo de red.');
    } finally {
      setSending(false);
      setArmed(false);
    }
  };

  const handleChannel = useCallback((ch: 'left' | 'right') => {
    setChannels((prev) => ({ ...prev, [ch]: true }));
  }, []);

  const handleRestart = useCallback(() => {
    session.restartSession();
    setFinished(false);
  }, [session]);

  const handleFinish = useCallback(() => {
    session.finishDiagnosis();
    setFinished(true);
  }, [session]);

  const handleNext = useCallback(() => {
    session.restartSession();
    setFinished(false);
  }, [session]);

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-lg font-bold">Diagnóstico de diademas</h2>
        <p className="text-sm text-zinc-400">
          Prueba micrófono (vúmetro + MUTE), altavoces L/R y monitoreo global de cable. Registra la baja en Snipe-IT si
          falla.
        </p>
      </header>

      <DeviceHeaderCard
        moduleLabel="Diadema en prueba"
        kind="audio"
        status={session.status}
        onRestart={handleRestart}
        onFinish={handleFinish}
        onNext={handleNext}
      />

      <div className="grid gap-4 lg:grid-cols-2" key={`hs-${session.generation}`}>
        <VuMeter onMuteResult={setMuteResult} onPeak={setPeak} />
        <ToneGenerator onChannelTested={handleChannel} />
      </div>

      <CableStabilityMonitor key={`hs-cab-${session.generation}`} durationSec={15} onFinish={setCableCuts} />

      <DiagnosticSummaryCard
        verdict={evalResult.verdict}
        metrics={evalResult.metrics}
        showFinished={finished}
        onAttachLog={attachVerdict}
        onDispose={() => setArmed(true)}
      />

      <section aria-label="Integración Snipe-IT" className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <TriangleAlert size={16} aria-hidden="true" />
            Baja por fallo · Snipe-IT
          </h3>
          {result !== null ? (
            <StatusBadge verdict={result.ok ? 'pass' : 'fail'} label={result.ok ? 'Registrada' : 'Rechazada'} />
          ) : apiState === 'online' ? (
            <StatusBadge verdict="pass" label="API disponible" />
          ) : apiState === 'offline' ? (
            <StatusBadge verdict="warn" label="API no disponible" />
          ) : apiState === 'checking' ? (
            <StatusBadge verdict="testing" label="Verificando…" />
          ) : null}
        </div>
        <p className="text-xs text-zinc-400">
          Envía los logs de esta sesión al inventario. El token vive solo en el backend. La conexión se verifica solo
          aquí, al usar esta sección.
        </p>
        <div className="mt-2">
          <button
            type="button"
            onClick={() =>
              void checkApi().then((ok) =>
                log(ok ? 'success' : 'warn', ok ? 'API Snipe-IT disponible.' : 'Backend no disponible: enciende server:dev o Docker (puerto 5055).'),
              )
            }
            disabled={apiState === 'checking' || sending}
            className="rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
          >
            {apiState === 'checking' ? 'Verificando…' : 'Verificar conexión'}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs text-zinc-300">
            Marca de la diadema
            <select
              value={brand}
              onChange={(e) => setBrand(e.target.value as BajaBrand)}
              className="min-h-[44px] rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
            >
              {BRANDS.map((b) => (
                <option key={b.key} value={b.key}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          {!armed ? (
            <button
              type="button"
              onClick={() => {
                setArmed(true);
                void checkApi();
              }}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-rose-500/40 bg-rose-600/20 px-4 text-sm text-rose-200 hover:bg-rose-600/30"
            >
              Dar de baja por fallo
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirmar baja">
              <span className="text-xs text-amber-200">¿Confirmas la baja de {brand} con los logs actuales?</span>
              <button
                type="button"
                disabled={sending}
                onClick={() => void sendBaja()}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-rose-500 bg-rose-600 px-4 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {sending ? 'Enviando…' : 'Sí, dar de baja'}
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={() => setArmed(false)}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-zinc-700 px-4 text-sm text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
        {apiState === 'offline' && (
          <p role="note" className="mt-2 text-xs text-amber-200">
            Backend no detectado. Puedes intentarlo igual, pero verifica que el servidor Express esté corriendo
            (desarrollo: <code className="font-mono">npm run server:dev</code> · puerto 5055).
          </p>
        )}
        {result !== null && (
          <p role="status" className={result.ok ? 'mt-2 text-xs text-emerald-300' : 'mt-2 text-xs text-rose-300'}>
            {result.message}
          </p>
        )}
      </section>
    </div>
  );
}
