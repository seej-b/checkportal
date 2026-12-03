import { RouterProvider } from 'react-router-dom';
import { appRouter } from './app/router';
import { LogProvider } from './app/providers/LogProvider';
import { PermissionsProvider } from './app/providers/PermissionsProvider';
import { AuthProvider } from './features/auth/AuthContext';

export function App(): JSX.Element {
  return (
    <LogProvider>
      <AuthProvider>
        <PermissionsProvider>
          <RouterProvider router={appRouter} />
        </PermissionsProvider>
      </AuthProvider>
    </LogProvider>
  );
}
