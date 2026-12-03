import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LogContext } from '../../../app/providers/LogProvider';
import { LOG_LEVEL_STYLES } from '../../constants/colors';
import { cn } from '../../lib/cn';
import type { LogLevel } from '../../types/common';

type FilterKey = LogLevel;

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'info', label: 'INFO' },
  { key: 'warn', label: 'WARN' },
  { key: 'error', label: 'FAIL' },
  { key: 'success', label: 'SUCCESS' },
];

function buildFileName(): string {
  const d = new Date();
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `checkportal-log-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.txt`;
}

export function LogConsole(): JSX.Element {
  const { entries, clear, exportText } = useContext(LogContext);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState<Record<FilterKey, boolean>>({
    info: true,
    warn: true,
    error: true,
    success: true,
  });
  const listRef = useRef<HTMLOListElement | null>(null);

  const counts = useMemo(() => {
    const base: Record<FilterKey, number> = { info: 0, warn: 0, error: 0, success: 0 };
    for (const e of entries) base[e.level] += 1;
    return base;
  }, [entries]);

  const visible = useMemo(() => entries.filter((e) => active[e.level]), [entries, active]);

  useEffect(() => {
    if (paused) return;
    const el = listRef.current;
    if (el !== null) el.scrollTop = el.scrollHeight;
  }, [visible.length, paused]);

  const toggle = (key: FilterKey): void => {
    setActive((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(exportText());
    } catch {
      // clipboard bloqueado: no crítico
    }
  };

  const handleExport = (): void => {
    const blob = new Blob([exportText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-label="Consola de eventos" className="flex h-full min-h-0 flex-col rounded-xl border border-zinc-800 bg-zinc-950">
      <header className="border-b border-zinc-800 px-3 py-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Consola · {visible.length}/{entries.length}
          </h2>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              className="rounded border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
            >
              {paused ? 'Reanudar' : 'Pausar'}
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
            >
              Copiar
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="rounded border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
            >
              Exportar .txt
            </button>
            <button
              type="button"
              onClick={clear}
              className="rounded border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
            >
              Limpiar
            </button>
          </div>
        </div>
        <div role="group" aria-label="Filtrar por nivel" className="mt-2 flex flex-wrap gap-1.5">
          {FILTERS.map(({ key, label }) => {
            const on = active[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggle(key)}
                aria-pressed={on}
                className={cn(
                  'rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold',
                  on
                    ? 'border-zinc-500 bg-zinc-800 text-zinc-100'
                    : 'border-zinc-800 bg-transparent text-zinc-600 line-through',
                )}
              >
                {label} · {counts[key]}
              </button>
            );
          })}
        </div>
      </header>
      <ol
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-label="Eventos del sistema"
        className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3 font-mono text-[11px] leading-relaxed"
      >
        {visible.length === 0 && (
          <li className="text-zinc-600">
            {entries.length === 0 ? '[—] Sin eventos. Inicia una prueba…' : '[—] Sin eventos para los filtros activos.'}
          </li>
        )}
        {visible.map((e) => (
          <li key={e.id} className="break-words">
            <span className="text-zinc-500">[{e.timestamp}]</span>{' '}
            <span className="text-zinc-400">[{e.module}]</span>{' '}
            <span className={cn(LOG_LEVEL_STYLES[e.level])}>{e.message}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
