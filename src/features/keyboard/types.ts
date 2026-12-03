export type KeyVisualState = 'untested' | 'pressed' | 'tested' | 'stuck';

export interface KeyTestState {
  pressed: ReadonlySet<string>;
  tested: ReadonlySet<string>;
  stuck: readonly string[];
  rolloverCurrent: number;
  rolloverMax: number;
  cableEvents: number;
  lastCableAt: string | null;
}

export interface UseKeyboardTestResult extends KeyTestState {
  totalKeys: number;
  testedCount: number;
  pendingCount: number;
  reset: () => void;
  stateOf: (code: string) => KeyVisualState;
}
