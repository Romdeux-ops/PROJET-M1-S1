import { useSyncExternalStore } from 'react'

/** Nom du cache du service worker (voir vite.config.ts) qui garde les donnees de consultation. */
export const OFFLINE_API_CACHE = 'fitcoach-api'

/**
 * Vide les donnees gardees pour le hors connexion. Le cache est indexe par adresse, pas par
 * utilisateur : il doit etre vide a la deconnexion et au changement de compte, sinon le suivant
 * sur le meme navigateur retrouverait les donnees du precedent.
 */
export async function purgeOfflineData() {
  try {
    if (typeof caches === 'undefined') return
    await caches.delete(OFFLINE_API_CACHE)
  } catch {
    // Cache indisponible (navigation privee, contexte non securise) : rien a purger.
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

/** Etat de la connexion du navigateur, mis a jour a chaque changement. */
export function useOnlineStatus() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  )
}
