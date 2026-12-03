export type Verdict = 'pass' | 'fail' | 'warn' | 'idle' | 'testing';

export interface TestSummary {
  id: string;
  label: string;
  verdict: Verdict;
  detail?: string;
  updatedAt: string;
}

export type LogLevel = 'info' | 'warn' | 'error' | 'success';

export interface LogEntry {
  id: string;
  timestamp: string;
  module: string;
  level: LogLevel;
  message: string;
}
