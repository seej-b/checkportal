import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { StatusBar } from './StatusBar';
import { LogConsole } from '@/shared/components/LogConsole/LogConsole';

export function AppShell(): JSX.Element {
  return (
    <div className="flex h-full flex-col bg-zinc-950 text-zinc-100">
      <Topbar />
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-60 shrink-0 border-r border-zinc-800 bg-zinc-900 md:block">
          <Sidebar />
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
        <aside className="hidden w-96 shrink-0 border-l border-zinc-800 bg-zinc-900 p-3 xl:block">
          <LogConsole />
        </aside>
      </div>
      {/* Consola móvil: visible solo en pantallas pequeñas */}
      <div className="max-h-56 overflow-hidden border-t border-zinc-800 p-2 xl:hidden">
        <LogConsole />
      </div>
      <StatusBar />
    </div>
  );
}
