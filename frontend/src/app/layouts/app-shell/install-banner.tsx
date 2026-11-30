import { Download, Share, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useInstallPrompt } from '@/lib/install-prompt'

/**
 * Invite a installer l'application, a partir de la 3e visite et jamais en boucle : « Plus tard » la
 * masque 30 jours. Absente quand l'application est deja installee.
 */
export function InstallBanner() {
  const { showBanner, ios, install, snooze } = useInstallPrompt()
  if (!showBanner) return null

  return (
    <aside
      aria-label="Installer l'application"
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-b bg-accent/60 px-4 py-2 text-sm"
    >
      <span className="flex items-center gap-2">
        <Download className="size-4 shrink-0 text-primary" aria-hidden />
        {ios ? (
          <span>
            Installez FitCoach : touchez{' '}
            <Share className="mx-0.5 inline size-4" aria-label="Partager" /> puis « Sur l&apos;écran
            d&apos;accueil ».
          </span>
        ) : (
          <span>Installez FitCoach pour y accéder plus vite, même sans connexion.</span>
        )}
      </span>
      <span className="flex items-center gap-2">
        {!ios && (
          <Button size="sm" onClick={() => void install()}>
            Installer
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={snooze}>
          <X /> Plus tard
        </Button>
      </span>
    </aside>
  )
}
