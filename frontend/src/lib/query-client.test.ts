import { useSession } from '@/lib/auth/session'

import { clearCacheWhenSessionEnds, createQueryClient } from './query-client'

const user = (id: string) => ({
  id,
  email: `${id}@fitcoach.dev`,
  firstName: 'Test',
  lastName: id,
  roles: ['ATHLETE' as const],
})

describe('clearCacheWhenSessionEnds', () => {
  afterEach(() => useSession.getState().logout())

  function setup() {
    useSession.getState().setSession('t', user('a'))
    const client = createQueryClient()
    client.setQueryData(['training', 'sessions'], [{ title: 'Séance du compte A' }])
    const stop = clearCacheWhenSessionEnds(client)
    return { client, stop }
  }

  it('vide le cache quand la session se termine, par déconnexion ou par expiration (401)', () => {
    const { client, stop } = setup()

    useSession.getState().logout()

    expect(client.getQueryData(['training', 'sessions'])).toBeUndefined()
    stop()
  })

  it('vide le cache quand un autre compte se connecte', () => {
    const { client, stop } = setup()

    useSession.getState().setSession('t2', user('b'))

    expect(client.getQueryData(['training', 'sessions'])).toBeUndefined()
    stop()
  })

  it('garde le cache quand le même compte se met simplement à jour', () => {
    const { client, stop } = setup()

    useSession.getState().setUser({ ...user('a'), firstName: 'Nouveau' })
    useSession.getState().setSession('t-renouvele', user('a'))

    expect(client.getQueryData(['training', 'sessions'])).toBeDefined()
    stop()
  })

  it('cesse d’écouter une fois arrêtée', () => {
    const { client, stop } = setup()
    stop()

    useSession.getState().logout()

    expect(client.getQueryData(['training', 'sessions'])).toBeDefined()
  })
})
