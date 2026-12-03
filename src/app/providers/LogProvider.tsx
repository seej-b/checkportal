import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import type { LogEntry, LogLevel } from '../../shared/types/common';
import { MAX_LOG_ENTRIES } from '../../shared/constants/colors';
import { createLogEntry } from '../../shared/lib/logger';

interface LogContextValue {
  entries: LogEntry[];
  push: (module: string, level: LogLevel, message: string) => void;
  clear: () => void;
  exportText: () => string;
}

export const LogContext = createContext<LogContextValue>({
  entries: [],
  push: () => undefined,
  clear: () => undefined,
  exportText: () => '',
});

export function LogProvider({ children }: { children: ReactNode }): JSX.Element {
  const [entries, setEntries] = useState<LogEntry[]>([]);

  const push = useCallback((module: string, level: LogLevel, message: string) => {
    const entry = createLogEntry(module, level, message);
    setEntries((prev) => [...prev.slice(-(MAX_LOG_ENTRIES - 1)), entry]);
  }, []);

  const clear = useCallback(() => setEntries([]), []);

  const exportText = useCallback(
    () => entries.map((e) => `[${e.timestamp}] [${e.module}] [${e.level}] ${e.message}`).join('\n'),
    [entries],
  );

  const value = useMemo(() => ({ entries, push, clear, exportText }), [entries, push, clear, exportText]);

  return <LogContext.Provider value={value}>{children}</LogContext.Provider>;
}
