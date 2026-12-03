import { useCallback, useEffect, useState } from 'react';
import { KeyboardMatrix } from '../components/KeyboardMatrix';
import { RolloverStats } from '../components/RolloverStats';
import { useKeyboardTest } from '../hooks/useKeyboardTest';
import { evaluateKeyboard } from '../keyboardEvaluator';
import { evaluateUsbError } from '@/features/core-devices/usbErrorEvaluator';
import { logEvaluation } from '@/shared/lib/evaluator';
import { CableStabilityMonitor } from '@/features/core-devices/components/CableStabilityMonitor';
import { useDeviceSession } from '@/shared/hooks/useDeviceSession';
import { useLogger } from '@/shared/hooks/useLogger';
import { DeviceHeaderCard, type UsbErrorSnapshot } from '@/shared/components/DeviceHeaderCard/DeviceHeaderCard';
import { DiagnosticSummaryCard } from '@/shared/components/DiagnosticSummaryCard/DiagnosticSummaryCard';

export function KeyboardPage(): JSX.Element {
  const test = useKeyboardTest();
  const session = useDeviceSession('teclados');
  const { log } = useLogger('teclados');
  const [typed, setTyped] = useState('');
  const [finished, setFinished] = useState(false);
  const [usbSnapshot, setUsbSnapshot] = useState<UsbErrorSnapshot | null>(null);

  const words = typed.trim() === '' ? 0 : typed.trim().split(/\s+/).length;

  // Nuevo dispositivo → ciclo aislado: contadores y texto limpios.
  useEffect(() => {
    if (session.generation === 0) return;
    test.reset();
    setTyped('');
    setFinished(false);
    setUsbSnapshot(null);
  }, [session.generation, test.reset]);

  useEffect(() => {
    if (test.testedCount > 0 && session.status === 'ready') session.beginDiagnosis();
  }, [test.testedCount, session]);

  const evalResult = evaluateKeyboard({
    testedCount: test.testedCount,
    totalKeys: test.totalKeys,
    rolloverMax: test.rolloverMax,
    stuckCount: test.stuck.length,
    cableEvents: test.cableEvents,
  });

  const usbEval =
    usbSnapshot === null
      ? null
      : evaluateUsbError({
          attempts: usbSnapshot.attempts,
          failures: usbSnapshot.failures,
          hasValidIdentity: usbSnapshot.hasValidIdentity,
          validLabel: usbSnapshot.validLabel,
          validVidPid: usbSnapshot.validVidPid,
        });

  const verdict = usbEval?.verdict === 'rejected' ? 'fail' : evalResult.verdict;
  const summaryMetrics = usbEval?.row !== null && usbEval?.row !== undefined ? [...evalResult.metrics, usbEval.row] : evalResult.metrics;

  const attachVerdict = useCallback(() => {
    logEvaluation(log, 'Veredicto teclado', { verdict, metrics: summaryMetrics });
  }, [verdict, summaryMetrics, log]);

  const handleDisposeEvidence = useCallback(() => {
    log('error', 'Baja solicitada por error de descriptor USB: registra el accesorio en Snipe-IT como defectuoso (firmware/circuito).');
    summaryMetrics.forEach((m) => log('error', `· [${m.status.toUpperCase()}] ${m.test} — ${m.measurement}`));
  }, [summaryMetrics, log]);

  const handleRestart = useCallback(() => {
    test.reset();
    setTyped('');
    setFinished(false);
    setUsbSnapshot(null);
    session.restartSession();
  }, [test, session]);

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
        <h2 className="text-lg font-bold">Diagnóstico de teclados</h2>
        <p className="text-sm text-zinc-400">
          Pulsa cada tecla física una vez (verde = OK). Mantén 5 s o deja repetir para probar pegadas (rojo).
          Para cable: mueve el conector durante el monitoreo de 15 s.
        </p>
      </header>

      <DeviceHeaderCard
        moduleLabel="Teclado en prueba"
        kind="keyboard"
        status={session.status}
        onRestart={handleRestart}
        onFinish={handleFinish}
        onNext={handleNext}
        onUsbError={setUsbSnapshot}
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <KeyboardMatrix stateOf={test.stateOf} />
        <RolloverStats
          testedCount={test.testedCount}
          pendingCount={test.pendingCount}
          totalKeys={test.totalKeys}
          rolloverCurrent={test.rolloverCurrent}
          rolloverMax={test.rolloverMax}
          stuck={test.stuck}
          cableEvents={test.cableEvents}
          lastCableAt={test.lastCableAt}
          onReset={test.reset}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-label="Prueba de escritura libre" className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
          <h3 className="text-sm font-semibold text-zinc-100">Tipeo rápido / escritura libre</h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Escribe aquí: valida repetición, latencia y caracteres. Las teclas también se marcan en la matriz.
          </p>
          <textarea
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            rows={4}
            placeholder="El veloz murciélago hindú comía feliz cardillo y kiwi… 1234567890"
            aria-label="Zona de escritura libre"
            className="mt-3 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3 font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-sky-500"
          />
          <p className="mt-1 text-[11px] text-zinc-500" aria-live="polite">
            {typed.length} caracteres · {words} palabras
          </p>
          {typed.length > 0 && (
            <button
              type="button"
              onClick={() => setTyped('')}
              className="mt-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              Limpiar texto
            </button>
          )}
        </section>
        <CableStabilityMonitor key={`kb-cab-${session.generation}`} durationSec={15} />
      </div>

      <DiagnosticSummaryCard
        verdict={verdict}
        metrics={summaryMetrics}
        showFinished={finished}
        onAttachLog={attachVerdict}
        onDispose={usbEval?.shouldDispose === true ? handleDisposeEvidence : undefined}
      />
    </div>
  );
}
