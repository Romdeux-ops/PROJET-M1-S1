import { useState } from 'react'
import { create } from 'zustand'

/** Evenement non standard (Chromium) qui permet de declencher l'installation depuis l'application. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const VISITS_KEY = 'fitcoach-visits'
const SESSION_KEY = 'fitcoach-visit-counted'
const DISMISSED_KEY = 'fitcoach-install-dismissed'

/** L'invitation n'apparait qu'a partir de la 3e visite : on ne harcele pas un nouvel utilisateur. */
export const MIN_VISITS = 3
/** Apres « Plus tard », on ne redemande pas avant ce delai. */
export const SNOOZE_DAYS = 30
const DAY_MS = 86_400_000

// Le stockage peut etre bloque (navigation privee) : sans lui, on ne propose simplement rien de collant.
function read(storage: () => Storage, key: string) {
  try {
    return storage().getItem(key)
  } catch {
    return null
  }
}

function write(storage: () => Storage, key: string, value: string) {
  try {
    storage().setItem(key, value)
  } catch {
    // Non memorise : l'invitation reste valable pour la session en cours.
  }
}

export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** Safari iOS n'a pas d'evenement d'installation : on explique le geste manuel. */
export function isIosSafari(userAgent = navigator.userAgent) {
  return (
    /iPhone|iPad|iPod/.test(userAgent) &&
    /Safari/.test(userAgent) &&
    !/CriOS|FxiOS|EdgiOS/.test(userAgent)
  )
}

/** Regle d'affichage du bandeau, isolee pour etre testee sans navigateur. */
export function shouldOfferInstall(input: {
  installable: boolean
  standalone: boolean
  visits: number
  dismissedAt: number | null
  now: number
}) {
  if (!input.installable || input.standalone) return false
  if (input.visits < MIN_VISITS) return false
  if (input.dismissedAt !== null && input.now - input.dismissedAt < SNOOZE_DAYS * DAY_MS)
    return false
  return true
}

interface InstallState {
  event: BeforeInstallPromptEvent | null
  installed: boolean
  visits: number
  dismissedAt: number | null
  ios: boolean
}

export const useInstallState = create<InstallState>(() => ({
  event: null,
  installed: false,
  visits: 0,
  dismissedAt: null,
  ios: false,
}))

let started = false

/** A appeler une fois au demarrage : compte la visite et ecoute les evenements d'installation. */
export function initInstallPrompt() {
  if (started) return
  started = true

  // Une visite = une session de navigation (onglet ouvert), pas un rechargement.
  let visits = Number(read(() => localStorage, VISITS_KEY)) || 0
  if (read(() => sessionStorage, SESSION_KEY) === null) {
    visits += 1
    write(() => localStorage, VISITS_KEY, String(visits))
    write(() => sessionStorage, SESSION_KEY, '1')
  }
  const dismissed = Number(read(() => localStorage, DISMISSED_KEY)) || null
  useInstallState.setState({ visits, dismissedAt: dismissed, ios: isIosSafari() })

  window.addEventListener('beforeinstallprompt', (event) => {
    // On garde l'evenement pour declencher l'installation au clic, a notre moment.
    event.preventDefault()
    useInstallState.setState({ event: event as BeforeInstallPromptEvent })
  })
  window.addEventListener('appinstalled', () => {
    useInstallState.setState({ event: null, installed: true })
  })
}

/** Remet a zero (tests uniquement) : les ecouteurs de `window` ne sont posees qu'une fois. */
export function resetInstallPromptForTests() {
  started = false
  useInstallState.setState({
    event: null,
    installed: false,
    visits: 0,
    dismissedAt: null,
    ios: false,
  })
}

export function useInstallPrompt() {
  const { event, installed, visits, dismissedAt, ios } = useInstallState()
  const standalone = isStandalone()
  // Fige a l'affichage : le delai de report se compte en jours, pas en secondes.
  const [now] = useState(() => Date.now())
  const installable = !installed && (event !== null || ios)

  async function install() {
    if (!event) return null
    await event.prompt()
    const { outcome } = await event.userChoice
    // Le navigateur ne laisse utiliser l'evenement qu'une fois.
    useInstallState.setState({ event: null })
    return outcome
  }

  function snooze() {
    const now = Date.now()
    write(() => localStorage, DISMISSED_KEY, String(now))
    useInstallState.setState({ dismissedAt: now })
  }

  return {
    /** Le navigateur propose l'installation (ou c'est Safari iOS) et l'application n'est pas deja installee. */
    canInstall: installable && !standalone,
    /** Safari iOS : pas de bouton, seulement une explication. */
    ios: ios && event === null,
    /** Le bandeau doit-il s'afficher maintenant ? */
    showBanner: shouldOfferInstall({
      installable,
      standalone,
      visits,
      dismissedAt,
      now,
    }),
    install,
    snooze,
  }
}
