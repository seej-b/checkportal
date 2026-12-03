import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './layout/AppShell';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { DevicesPage } from '@/features/core-devices/pages/DevicesPage';
import { HeadsetPage } from '@/features/headset/pages/HeadsetPage';
import { KeyboardPage } from '@/features/keyboard/pages/KeyboardPage';
import { MousePage } from '@/features/mouse/pages/MousePage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { UsersPage } from '@/features/admin/UsersPage';

export const appRouter = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'dispositivos', element: <DevicesPage /> },
      { path: 'diademas', element: <HeadsetPage /> },
      { path: 'teclados', element: <KeyboardPage /> },
      { path: 'ratones', element: <MousePage /> },
      { path: 'usuarios', element: <UsersPage /> },
    ],
  },
]);
