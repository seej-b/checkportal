import { useCallback, useContext } from 'react';
import { LogContext } from '../../app/providers/LogProvider';
import type { LogLevel } from '../types/common';

export function useLogger(module: string): {
  log: (level: LogLevel, message: string) => void;
} {
  const ctx = useContext(LogContext);
  const log = useCallback(
    (level: LogLevel, message: string) => {
      ctx.push(module, level, message);
    },
    [ctx, module],
  );
  return { log };
}
