export type MouseButtonId = 'left' | 'middle' | 'right' | 'm4' | 'm5';

export interface MouseCounts extends Record<MouseButtonId, number> {}

export interface UseMouseTestResult {
  counts: MouseCounts;
  tested: ReadonlySet<MouseButtonId>;
  totalClicks: number;
  lastIntervalMs: number | null;
  doubleClickFaults: number;
  lastFaultAt: string | null;
  wheelUp: number;
  wheelDown: number;
  lastWheelDelta: number | null;
  moveDistance: number;
  scrollUpEvents: number;
  scrollDownEvents: number;
  invertedEvents: number;
  stabilityPct: number;
  registerClick: (button: number) => void;
  /** Solo registra si `button` coincide con la casilla esperada; si no, avisa y retorna false. */
  attemptClick: (button: number, expected: number) => boolean;
  registerWheel: (deltaY: number) => void;
  /** Igual que registerWheel + detección estricta de inversión (2+ pulsos opuestos). */
  registerScrollGesture: (deltaY: number) => void;
  reset: () => void;
  isTested: (id: MouseButtonId) => boolean;
}

export const MOUSE_BUTTON_LABEL: Record<MouseButtonId, string> = {
  left: 'Izquierdo',
  middle: 'Central',
  right: 'Derecho',
  m4: 'Lateral M4',
  m5: 'Lateral M5',
};

export const DOUBLE_CLICK_THRESHOLD_MS = 50;
