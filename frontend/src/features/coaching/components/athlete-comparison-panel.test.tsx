import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'

import { server } from '@/mocks/node'
import { loginAs, renderWithProviders } from '@/test/utils'

import type { AthleteComparisonRow } from '../schemas'
import { AthleteComparisonPanel } from './athlete-comparison-panel'

function row(
  id: string,
  name: string,
  overrides: Partial<AthleteComparisonRow>,
): AthleteComparisonRow {
  return {
    athlete: { id, firstName: name, lastName: 'Test', avatarUrl: null },
    sessions: 0,
    trainingDays: 0,
    volumeKg: 0,
    previousVolumeKg: 0,
    plannedSessions: 0,
    doneSessions: 0,
    adherencePercent: null,
    currentStreakDays: 0,
    ...overrides,
  }
}

function respondWith(athletes: AthleteComparisonRow[], seenWeeks?: number[]) {
  server.use(
    http.get('*/api/coaching/comparison', ({ request }) => {
      const weeks = Number(new URL(request.url).searchParams.get('weeks'))
      seenWeeks?.push(weeks)
      return HttpResponse.json({ weeks, from: '2026-11-01', to: '2026-11-28', athletes })
    }),
  )
}

const THREE = [
  row('a', 'Alice', { sessions: 9, volumeKg: 9000, previousVolumeKg: 6000, adherencePercent: 90 }),
  row('b', 'Bruno', {
    sessions: 5,
    volumeKg: 12000,
    previousVolumeKg: 15000,
    adherencePercent: 50,
  }),
  row('c', 'Chloé', { sessions: 2, volumeKg: 1500, previousVolumeKg: 0 }),
]

describe('AthleteComparisonPanel', () => {
  beforeEach(() => loginAs('COACH'))

  it('classe les athlètes par séances par défaut', async () => {
    respondWith(THREE)
    renderWithProviders(<AthleteComparisonPanel />)

    const list = await screen.findByRole('list', { name: /classement par séances/i })
    const names = within(list)
      .getAllByText(/Test$/)
      .map((node) => node.textContent)
    expect(names).toEqual(['Alice Test', 'Bruno Test', 'Chloé Test'])
    expect(within(list).getByText('9 séances')).toBeInTheDocument()
  })

  it('change de critère : le volume réordonne et affiche la tendance', async () => {
    respondWith(THREE)
    const { user } = renderWithProviders(<AthleteComparisonPanel />)
    await screen.findByRole('list', { name: /classement par séances/i })

    await user.click(screen.getByRole('button', { name: 'Volume' }))

    const list = await screen.findByRole('list', { name: /classement par volume/i })
    const names = within(list)
      .getAllByText(/Test$/)
      .map((node) => node.textContent)
    expect(names[0]).toBe('Bruno Test')
    expect(within(list).getByLabelText(/en hausse de 50 %/)).toBeInTheDocument()
    expect(within(list).getByLabelText(/en baisse de 20 %/)).toBeInTheDocument()
    expect(within(list).getByText('Pas de période précédente')).toBeInTheDocument()
  })

  it('signale l’assiduité manquante sans classer l’athlète', async () => {
    respondWith(THREE)
    const { user } = renderWithProviders(<AthleteComparisonPanel />)
    await screen.findByRole('list', { name: /classement par séances/i })

    await user.click(screen.getByRole('button', { name: 'Assiduité' }))

    const list = await screen.findByRole('list', { name: /classement par assiduité/i })
    expect(within(list).getByText('Aucune séance planifiée')).toBeInTheDocument()
  })

  it('redemande les données quand la période change', async () => {
    const seen: number[] = []
    respondWith(THREE, seen)
    const { user } = renderWithProviders(<AthleteComparisonPanel />)
    await screen.findByRole('list', { name: /classement par séances/i })
    expect(seen).toEqual([4])

    await user.click(screen.getByRole('button', { name: '8 sem.' }))

    await screen.findByRole('list', { name: /classement par séances/i })
    expect(seen).toContain(8)
    expect(screen.getByRole('button', { name: '8 sem.' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('explique qu’il faut au moins deux athlètes', async () => {
    respondWith([THREE[0]!])
    renderWithProviders(<AthleteComparisonPanel />)

    expect(await screen.findByText(/au moins deux athlètes/i)).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: /classement/i })).not.toBeInTheDocument()
  })

  it('rappelle que la comparaison reste privée au coach', async () => {
    respondWith(THREE)
    renderWithProviders(<AthleteComparisonPanel />)

    expect(await screen.findByText(/visible par vous seul/i)).toBeInTheDocument()
  })

  it('reste lisible quand le serveur échoue', async () => {
    server.use(
      http.get('*/api/coaching/comparison', () =>
        HttpResponse.json({ title: 'Erreur' }, { status: 500 }),
      ),
    )
    renderWithProviders(<AthleteComparisonPanel />)

    expect(await screen.findByText(/comparaison est indisponible/i)).toBeInTheDocument()
  })
})
