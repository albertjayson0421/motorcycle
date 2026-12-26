import { QueryClient, QueryClientProvider, type Query } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { ApiError } from './api/client'
import { onSessionChange } from './api/session'
import { GarageProvider } from './components/garage/GarageProvider'
import { ToastProvider } from './components/ui/ToastProvider'
import { router } from './router'
import './theme/theme.css'

const queryClient = new QueryClient({
  defaultOptions: {
    // Always try, even if the browser thinks it is offline. The server may be on the same computer, and if it can't be
    // reached, people should hear about it instead of waiting.
    mutations: { networkMode: 'always' },
    queries: {
      networkMode: 'always',
      refetchOnReconnect: true,
      // Asking again helps when the server was unreachable or failed, not when it said no.
      retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})

// What one person loaded must never be shown to the next one. The shop's settings are the same for everyone.
const personal = { predicate: (query: Query) => query.queryKey[0] !== 'shop' }
onSessionChange(() => {
  queryClient.getQueryCache().findAll(personal).forEach((query) => query.reset())
  // First let React close the pages that need a session. Then load again only what is still open.
  setTimeout(() => void queryClient.refetchQueries({ ...personal, type: 'active' }))
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <GarageProvider>
          {/* Filters live in the address, and React may delay changes in a transition. Then typed letters get lost. */}
          <RouterProvider router={router} useTransitions={false} />
        </GarageProvider>
      </ToastProvider>
    </QueryClientProvider>
  </StrictMode>,
)
