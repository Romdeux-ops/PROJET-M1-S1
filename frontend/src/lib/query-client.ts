import { MutationCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { ApiError, getErrorMessage } from '@/lib/api/errors'

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Message de succes affiche en toast. */
      successMessage?: string
      /** Desactive le toast d'erreur global (la feature gere l'erreur elle-meme). */
      silentError?: boolean
    }
  }
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Hors connexion on tente quand meme la requete : le service worker repond depuis son cache.
        networkMode: 'offlineFirst',
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.isClientError) return false
          if (!navigator.onLine) return false
          return failureCount < 2
        },
      },
      // Une ecriture hors connexion echoue tout de suite (message clair) au lieu de rester en attente
      // puis de partir seule, sans prevenir, a la reconnexion.
      mutations: { networkMode: 'always' },
    },
    mutationCache: new MutationCache({
      onSuccess: (_data, _vars, _ctx, mutation) => {
        const message = mutation.meta?.successMessage
        if (message) toast.success(message)
      },
      onError: (error, _vars, _ctx, mutation) => {
        if (mutation.meta?.silentError) return
        toast.error(getErrorMessage(error))
      },
    }),
  })
}
