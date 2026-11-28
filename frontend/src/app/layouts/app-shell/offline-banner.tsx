import { WifiOff } from 'lucide-react'

import { useOnlineStatus } from '@/lib/offline'

/** Bandeau affiche tant que le navigateur est hors connexion. */
export function OfflineBanner() {
  const online = useOnlineStatus()
  if (online) return null

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b bg-warning/15 px-4 py-2 text-center text-sm text-foreground"
    >
      <WifiOff className="size-4 shrink-0" />
      <span>
        Vous êtes hors connexion : vous consultez les dernières données enregistrées. Les
        modifications seront possibles dès le retour du réseau.
      </span>
    </div>
  )
}
