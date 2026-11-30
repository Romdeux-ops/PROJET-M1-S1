import { registerSW } from 'virtual:pwa-register'
import { toast } from 'sonner'

/**
 * Enregistre le service worker (production uniquement). Une nouvelle version n'est jamais appliquee
 * d'office, pour ne pas couper l'utilisateur au milieu d'un formulaire : il choisit le moment.
 */
export function registerServiceWorker() {
  const update = registerSW({
    onNeedRefresh() {
      toast('Une nouvelle version de FitCoach est disponible', {
        duration: Infinity,
        action: { label: 'Mettre à jour', onClick: () => void update(true) },
      })
    },
    onOfflineReady() {
      toast.success('FitCoach est prêt pour une consultation hors connexion')
    },
  })
}
