import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { InstallBanner } from '@/app/layouts/app-shell/install-banner'

import {
  initInstallPrompt,
  isIosSafari,
  MIN_VISITS,
  resetInstallPromptForTests,
  shouldOfferInstall,
  SNOOZE_DAYS,
  useInstallState,
} from './install-prompt'

const DAY = 86_400_000
const base = {
  installable: true,
  standalone: false,
  visits: MIN_VISITS,
  dismissedAt: null,
  now: 1_000_000_000_000,
}

describe('shouldOfferInstall', () => {
  it('propose à partir de la 3e visite', () => {
    expect(shouldOfferInstall({ ...base, visits: MIN_VISITS - 1 })).toBe(false)
    expect(shouldOfferInstall(base)).toBe(true)
  })

  it('ne propose rien si le navigateur ne le permet pas ou si l’application est déjà installée', () => {
    expect(shouldOfferInstall({ ...base, installable: false })).toBe(false)
    expect(shouldOfferInstall({ ...base, standalone: true })).toBe(false)
  })

  it('respecte le report « Plus tard » pendant 30 jours', () => {
    const dismissedAt = base.now - (SNOOZE_DAYS - 1) * DAY
    expect(shouldOfferInstall({ ...base, dismissedAt })).toBe(false)
    expect(shouldOfferInstall({ ...base, dismissedAt: base.now - (SNOOZE_DAYS + 1) * DAY })).toBe(
      true,
    )
  })
})

describe('isIosSafari', () => {
  it('reconnaît Safari sur iPhone mais pas Chrome iOS', () => {
    const safari =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605 Version/17.0 Mobile/15E148 Safari/604.1'
    expect(isIosSafari(safari)).toBe(true)
    expect(isIosSafari(safari.replace('Version/17.0', 'CriOS/120'))).toBe(false)
    expect(isIosSafari('Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537')).toBe(false)
  })
})

function fakeInstallEvent(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: ReturnType<typeof vi.fn>
    userChoice: Promise<{ outcome: string }>
  }
  event.prompt = vi.fn().mockResolvedValue(undefined)
  event.userChoice = Promise.resolve({ outcome })
  return event
}

function startWithVisits(visits: number) {
  localStorage.setItem('fitcoach-visits', String(visits - 1))
  sessionStorage.clear()
  resetInstallPromptForTests()
  initInstallPrompt()
}

describe('InstallBanner', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    resetInstallPromptForTests()
  })

  it('n’apparaît pas avant la 3e visite, même si le navigateur propose l’installation', () => {
    startWithVisits(MIN_VISITS - 1)
    render(<InstallBanner />)

    act(() => void window.dispatchEvent(fakeInstallEvent()))

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
  })

  it('compte une visite par session, pas par rechargement', () => {
    startWithVisits(2)
    expect(useInstallState.getState().visits).toBe(2)

    resetInstallPromptForTests()
    initInstallPrompt()

    expect(useInstallState.getState().visits).toBe(2)
  })

  it('apparaît à la 3e visite et lance l’installation au clic', async () => {
    startWithVisits(MIN_VISITS)
    const event = fakeInstallEvent()
    render(<InstallBanner />)
    act(() => void window.dispatchEvent(event))

    expect(event.defaultPrevented).toBe(true)
    await userEvent.click(await screen.findByRole('button', { name: 'Installer' }))

    expect(event.prompt).toHaveBeenCalledOnce()
    // L'evenement n'est utilisable qu'une fois : le bandeau disparait.
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
  })

  it('« Plus tard » masque le bandeau et se souvient du choix', async () => {
    startWithVisits(MIN_VISITS)
    render(<InstallBanner />)
    act(() => void window.dispatchEvent(fakeInstallEvent()))

    await userEvent.click(await screen.findByRole('button', { name: /plus tard/i }))

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(Number(localStorage.getItem('fitcoach-install-dismissed'))).toBeGreaterThan(0)
    // Nouvelle session : toujours masque.
    startWithVisits(MIN_VISITS + 1)
    render(<InstallBanner />)
    act(() => void window.dispatchEvent(fakeInstallEvent()))
    expect(screen.queryAllByRole('complementary')).toHaveLength(0)
  })

  it('disparaît une fois l’application installée', async () => {
    startWithVisits(MIN_VISITS)
    render(<InstallBanner />)
    act(() => void window.dispatchEvent(fakeInstallEvent()))
    await screen.findByRole('complementary')

    act(() => void window.dispatchEvent(new Event('appinstalled')))

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
  })

  it('reste caché quand l’application tourne déjà en mode installé', () => {
    const original = window.matchMedia
    window.matchMedia = ((query: string) => ({
      ...original(query),
      matches: query.includes('standalone'),
    })) as typeof window.matchMedia
    startWithVisits(MIN_VISITS)
    render(<InstallBanner />)

    act(() => void window.dispatchEvent(fakeInstallEvent()))

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    window.matchMedia = original
  })
})
