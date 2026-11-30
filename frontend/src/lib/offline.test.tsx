import { act, render, screen } from '@testing-library/react'

import { OfflineBanner } from '@/app/layouts/app-shell/offline-banner'
import { getErrorMessage } from '@/lib/api/errors'
import { useSession } from '@/lib/auth/session'
import { OFFLINE_API_CACHE, purgeOfflineData } from '@/lib/offline'

function setOnline(value: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value)
}

function stubCaches() {
  const deleted: string[] = []
  vi.stubGlobal('caches', {
    delete: vi.fn((name: string) => {
      deleted.push(name)
      return Promise.resolve(true)
    }),
  })
  return deleted
}

const user = (id: string) => ({
  id,
  email: `${id}@fitcoach.dev`,
  firstName: 'Test',
  lastName: id,
  roles: ['ATHLETE' as const],
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  useSession.getState().logout()
})

describe('OfflineBanner', () => {
  it('ne montre rien quand la connexion est là', () => {
    setOnline(true)
    render(<OfflineBanner />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('apparaît à la perte du réseau et disparaît à son retour', () => {
    setOnline(true)
    render(<OfflineBanner />)

    act(() => {
      setOnline(false)
      window.dispatchEvent(new Event('offline'))
    })
    expect(screen.getByRole('status')).toHaveTextContent(/hors connexion/i)

    act(() => {
      setOnline(true)
      window.dispatchEvent(new Event('online'))
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})

describe('purgeOfflineData', () => {
  it('supprime le cache des données hors connexion', async () => {
    const deleted = stubCaches()

    await purgeOfflineData()

    expect(deleted).toEqual([OFFLINE_API_CACHE])
  })

  it('ne casse rien quand le cache est indisponible', async () => {
    vi.stubGlobal('caches', undefined)
    await expect(purgeOfflineData()).resolves.toBeUndefined()

    vi.stubGlobal('caches', { delete: () => Promise.reject(new Error('refusé')) })
    await expect(purgeOfflineData()).resolves.toBeUndefined()
  })

  it('est déclenché à la déconnexion', () => {
    useSession.getState().setSession('t', user('a'))
    const deleted = stubCaches()

    useSession.getState().logout()

    expect(deleted).toEqual([OFFLINE_API_CACHE])
  })

  it('est déclenché quand un autre compte se connecte, pas pour le même', () => {
    useSession.getState().setSession('t', user('a'))
    const deleted = stubCaches()

    useSession.getState().setSession('t2', user('a'))
    expect(deleted).toHaveLength(0)

    useSession.getState().setSession('t3', user('b'))
    expect(deleted).toEqual([OFFLINE_API_CACHE])
  })
})

describe('getErrorMessage hors connexion', () => {
  it('explique que l’action demande une connexion', () => {
    setOnline(false)

    expect(getErrorMessage(new TypeError('Failed to fetch'))).toMatch(/hors connexion/i)
  })

  it('garde le message habituel quand le réseau est là', () => {
    setOnline(true)

    expect(getErrorMessage(new TypeError('Failed to fetch'))).toMatch(/Impossible de joindre/)
  })
})
