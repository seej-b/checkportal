import type { LogEntry, LogLevel } from '../types/common';
import { nowTime, uid } from './time';

export function createLogEntry(module: string, level: LogLevel, message: string): LogEntry {
  return {
    id: uid('log'),
    timestamp: nowTime(),
    module,
    level,
    message,
  };
}

export function formatLogLine(entry: LogEntry): string {
  return `[${entry.timestamp}] [${entry.module}] ${entry.message}`;
}
