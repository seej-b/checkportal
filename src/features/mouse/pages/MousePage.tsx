import { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useMouseTest } from '../hooks/useMouseTest';
import { evaluateMouse } from '../mouseEvaluator';
import { evaluateUsbError } from '@/features/core-devices/usbErrorEvaluator';
import { ClickPads } from '../components/ClickPads';
import { DragHoldTest } from '../components/DragHoldTest';
import { DoubleClickTest } from '../components/DoubleClickTest';
import { TrackingCanvas } from '../components/TrackingCanvas';
import { WheelTest } from '../components/WheelTest';
import { ScrollQualityTest } from '../components/ScrollQualityTest';
import { TextSelectionDragTest } from '../components/TextSelectionDragTest';
import { logEvaluation } from '@/shared/lib/evaluator';
import { CableStabilityMonitor } from '@/features/core-devices/components/CableStabilityMonitor';
import { useDeviceSession } from '@/shared/hooks/useDeviceSession';
import { useLogger } from '@/shared/hooks/useLogger';
import { DeviceHeaderCard, type UsbErrorSnapshot } from '@/shared/components/DeviceHeaderCard/DeviceHeaderCard';
import { DiagnosticSummaryCard } from '@/shared/components/DiagnosticSummaryCard/DiagnosticSummaryCard';

export function MousePage(): JSX.Element {
  const test = useMouseTest();
  const session = useDeviceSession('ratones');
  const { log } = useLogger('ratones');
  const [dragPasses, setDragPasses] = useState(0);
  const [dragFails, setDragFails] = useState(0);
  const [trackingJumps, setTrackingJumps] = useState(0);
  const [selectionAttempts, setSelectionAttempts] = useState(0);
  const [selectionDrops, setSelectionDrops] = useState(0);
  const [cableCuts, setCableCuts] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [usbSnapshot, setUsbSnapshot] = useState<UsbErrorSnapshot | null>(null);

  // Nuevo dispositivo → ciclo aislado: contadores limpios y remontado de zonas con estado.
  useEffect(() => {
    if (session.generation === 0) return;
    test.reset();
    setDragPasses(0);
    setDragFails(0);
    setTrackingJumps(0);
    setSelectionAttempts(0);
    setSelectionDrops(0);
    setCableCuts(null);
    setFinished(false);
    setUsbSnapshot(null);
  }, [session.generation, test.reset]);

  useEffect(() => {
    if (test.totalClicks > 0 && session.status === 'ready') session.beginDiagnosis();
  }, [test.totalClicks, session]);

  const handleDragOutcome = useCallback((result: 'pass' | 'fail') => {
    if (result === 'pass') setDragPasses((n) => n + 1);
    else setDragFails((n) => n + 1);
  }, []);

  const handleTracking = useCallback((m: { jumps: number; distance: number }) => {
    setTrackingJumps(m.jumps);
  }, []);

  const handleSelectionResult = useCallback((info: { drops: number }) => {
    setSelectionAttempts((n) => n + 1);
    setSelectionDrops((n) => n + info.drops);
  }, []);

  const evalResult = evaluateMouse({
    leftClicks: test.counts.left,
    middleClicks: test.counts.middle,
    rightClicks: test.counts.right,
    doubleClickFaults: test.doubleClickFaults,
    dragPasses,
    dragFails,
    wheelUp: test.wheelUp,
    wheelDown: test.wheelDown,
    invertedEvents: test.invertedEvents,
    selectionAttempts,
    selectionDrops,
  });

  const metricsWithTracking =
    trackingJumps > 0
      ? [...evalResult.metrics, { test: 'Tracking del sensor', measurement: `${trackingJumps} salto(s)`, status: 'warn' as const }]
      : evalResult.metrics;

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
  const summaryMetrics =
    usbEval?.row !== null && usbEval?.row !== undefined ? [...metricsWithTracking, usbEval.row] : metricsWithTracking;

  const attachVerdict = useCallback(() => {
    logEvaluation(log, 'Veredicto ratón', { verdict, metrics: summaryMetrics });
  }, [verdict, summaryMetrics, log]);

  const handleDisposeEvidence = useCallback(() => {
    log('error', 'Baja solicitada por error de descriptor USB: registra el accesorio en Snipe-IT como defectuoso (firmware/circuito).');
    summaryMetrics.forEach((m) => log('error', `· [${m.status.toUpperCase()}] ${m.test} — ${m.measurement}`));
  }, [summaryMetrics, log]);

  const handleRestart = useCallback(() => {
    test.reset();
    setDragPasses(0);
    setDragFails(0);
    setTrackingJumps(0);
    setSelectionAttempts(0);
    setSelectionDrops(0);
    setCableCuts(null);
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
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Diagnóstico de ratones</h2>
          <p className="text-sm text-zinc-400">
            Switches, doble clic (&lt;50 ms = FAIL), drag &amp; hold, tracking y rueda. Total clics: {test.totalClicks} ·
            distancia: {Math.round(test.moveDistance)} px.
          </p>
        </div>
        <button
          type="button"
          onClick={test.reset}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-700 px-4 text-sm text-zinc-200 hover:bg-zinc-800"
        >
          <RotateCcw size={15} aria-hidden="true" />
          Reiniciar
        </button>
      </header>

      <DeviceHeaderCard
        moduleLabel="Ratón en prueba"
        kind="mouse"
        status={session.status}
        onRestart={handleRestart}
        onFinish={handleFinish}
        onNext={handleNext}
        onUsbError={setUsbSnapshot}
      />

      <div className="grid gap-4 lg:grid-cols-2" key={`ms-${session.generation}`}>
        <ClickPads counts={test.counts} tested={test.tested} attemptClick={test.attemptClick} />
        <DoubleClickTest
          lastIntervalMs={test.lastIntervalMs}
          doubleClickFaults={test.doubleClickFaults}
          lastFaultAt={test.lastFaultAt}
          attemptClick={test.attemptClick}
        />
        <DragHoldTest onOutcome={handleDragOutcome} />
        <WheelTest
          wheelUp={test.wheelUp}
          wheelDown={test.wheelDown}
          lastWheelDelta={test.lastWheelDelta}
          registerWheel={test.registerWheel}
        />
      </div>

      <TrackingCanvas key={`trk-${session.generation}`} onMetrics={handleTracking} />
      <ScrollQualityTest
        up={test.scrollUpEvents}
        down={test.scrollDownEvents}
        inverted={test.invertedEvents}
        stability={test.stabilityPct}
        registerScrollGesture={test.registerScrollGesture}
      />
      <TextSelectionDragTest key={`sel-${session.generation}`} onResult={handleSelectionResult} />
      <CableStabilityMonitor key={`cab-${session.generation}`} durationSec={15} onFinish={setCableCuts} />
      {cableCuts !== null && cableCuts > 0 && (
        <p role="note" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          Cable USB con {cableCuts} corte(s) en 15 s: si el ratón se congela al mover el cable, reemplázalo.
        </p>
      )}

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
