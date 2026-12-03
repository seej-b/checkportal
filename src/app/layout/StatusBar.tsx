import { useContext } from 'react';
import { LogContext } from '../providers/LogProvider';

export function StatusBar(): JSX.Element {
  const { entries } = useContext(LogContext);
  const errors = entries.filter((e) => e.level === 'error').length;
  const warns = entries.filter((e) => e.level === 'warn').length;

  return (
    <footer className="flex h-8 items-center justify-between border-t border-zinc-800 bg-zinc-900 px-4 text-[11px] text-zinc-500">
      <span>
        checkportal · <span className="text-zinc-400">LAN</span> · puerto 5055
      </span>
      <span role="status">
        eventos: {entries.length} · errores: <span className="text-rose-300">{errors}</span> · avisos:{' '}
        <span className="text-amber-300">{warns}</span>
      </span>
    </footer>
  );
}
