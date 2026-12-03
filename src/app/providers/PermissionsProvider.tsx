import { createContext, useMemo, useState, type ReactNode } from 'react';

interface PermissionsState {
  mic: PermissionState | 'unknown';
  hid: boolean;
  setMic: (s: PermissionState | 'unknown') => void;
  setHid: (v: boolean) => void;
}

export const PermissionsContext = createContext<PermissionsState>({
  mic: 'unknown',
  hid: false,
  setMic: () => undefined,
  setHid: () => undefined,
});

export function PermissionsProvider({ children }: { children: ReactNode }): JSX.Element {
  const [mic, setMic] = useState<PermissionState | 'unknown'>('unknown');
  const [hid, setHid] = useState(false);

  const value = useMemo(() => ({ mic, hid, setMic, setHid }), [mic, hid]);
  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>;
}
