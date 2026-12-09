import { QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from '../components/Toast'
import { errorMessage } from '../services/errors'

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // First-load errors are shown on the page (ErrorState). Only background refresh errors get a toast.
    onError: (error, query) => {
      if (query.state.data !== undefined) toast.error('Could not refresh your data', errorMessage(error))
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      // Coming back to the tab (e.g. after studying on the phone) loads the latest data.
      refetchOnWindowFocus: true,
    },
    mutations: { retry: 0 },
  },
})
