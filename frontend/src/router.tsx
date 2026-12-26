import { createBrowserRouter } from 'react-router'
import { Loading } from './components/ui/Loading'
import { RequireUser } from './features/auth/RequireUser'
import { AgentEditPage } from './pages/admin/AgentEditPage'
import { AgentsPage } from './pages/admin/AgentsPage'
import { DashboardPage } from './pages/admin/DashboardPage'
import { FleetPage } from './pages/admin/FleetPage'
import { MotorcycleEditPage } from './pages/admin/MotorcycleEditPage'
import { AppLayout } from './pages/AppLayout'
import { CrashPage } from './pages/CrashPage'
import { CreditsPage } from './pages/CreditsPage'
import { DeskPage } from './pages/DeskPage'
import { HandoverPage } from './pages/HandoverPage'
import { MotorcyclePage } from './pages/MotorcyclePage'
import { MotorcyclesPage } from './pages/MotorcyclesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'
import { RentalPage } from './pages/RentalPage'
import { RentalsPage } from './pages/RentalsPage'
import { SignInPage } from './pages/SignInPage'

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <CrashPage />,
    children: [
      { path: '/', element: <MotorcyclesPage /> },
      { path: '/motorcycles/:id', element: <MotorcyclePage /> },
      { path: '/login', element: <SignInPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/credits', element: <CreditsPage /> },
      {
        element: <RequireUser roles={['client', 'agent', 'admin']} />,
        children: [
          { path: '/rentals', element: <RentalsPage /> },
          { path: '/rentals/:id', element: <RentalPage /> },
        ],
      },
      {
        element: <RequireUser roles={['agent', 'admin']} />,
        children: [
          { path: '/desk', element: <DeskPage /> },
          { path: '/rentals/:id/check-out', element: <HandoverPage action="check_out" /> },
          { path: '/rentals/:id/check-in', element: <HandoverPage action="check_in" /> },
        ],
      },
      {
        element: <RequireUser roles={['admin']} />,
        children: [
          { path: '/admin', element: <DashboardPage /> },
          { path: '/admin/motorcycles', element: <FleetPage /> },
          { path: '/admin/motorcycles/new', element: <MotorcycleEditPage /> },
          { path: '/admin/motorcycles/:id', element: <MotorcycleEditPage /> },
          { path: '/admin/agents', element: <AgentsPage /> },
          { path: '/admin/agents/new', element: <AgentEditPage /> },
          { path: '/admin/agents/:id', element: <AgentEditPage /> },
        ],
      },
      // For design work only, so the finished build leaves it out.
      ...(import.meta.env.DEV
        ? [
            {
              path: '/ui-kit',
              lazy: async () => ({ Component: (await import('./pages/UiKitPage')).UiKitPage }),
              hydrateFallbackElement: <Loading />,
            },
          ]
        : []),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
