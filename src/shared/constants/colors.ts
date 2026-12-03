import type { LogLevel, Verdict } from '../types/common';

export const VERDICT_STYLES: Record<Verdict, string> = {
  pass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  fail: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  warn: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  testing: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  idle: 'bg-zinc-500/15 text-zinc-300 border-zinc-700',
};

export const LOG_LEVEL_STYLES: Record<LogLevel, string> = {
  info: 'text-sky-300',
  success: 'text-emerald-300',
  warn: 'text-amber-300',
  error: 'text-rose-300',
};

export const MAX_LOG_ENTRIES = 500;
