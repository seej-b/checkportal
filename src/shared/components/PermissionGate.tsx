import { useContext, type ReactNode } from 'react';
import { PermissionsContext } from '@/app/providers/PermissionsProvider';
import { Button } from './Button/Button';

interface PermissionGateProps {
  title: string;
  hint: string;
  children: ReactNode;
  onRequest: () => Promise<void>;
  granted: boolean;
}

export function PermissionGate({ title, hint, children, onRequest, granted }: PermissionGateProps): JSX.Element {
  const perms = useContext(PermissionsContext);
  void perms;

  if (granted) return <>{children}</>;

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
      <h3 className="text-sm font-semibold text-amber-200">{title}</h3>
      <p className="mt-1 text-xs text-amber-100/80">{hint}</p>
      <div className="mt-3">
        <Button onClick={() => void onRequest()}>Solicitar permiso</Button>
      </div>
    </div>
  );
}
