import { render, screen, within } from '@testing-library/react'

import { daysLeft } from '../challenge-utils'
import type { Challenge } from '../schemas'
import { ChallengeList } from './challenge-list'

function challenge(overrides: Partial<Challenge>): Challenge {
  return {
    code: 'X',
    name: 'Défi',
    description: 'Description',
    metric: 'SESSIONS',
    period: 'WEEK',
    target: 3,
    progress: 1,
    completed: false,
    completedAt: null,
    periodStart: '2026-11-23',
    periodEnd: '2099-12-31',
    timesCompleted: 0,
    ...overrides,
  }
}

describe('ChallengeList', () => {
  it('sépare les défis de la semaine et du mois', () => {
    render(
      <ChallengeList
        challenges={[
          challenge({ code: 'A', name: 'Hebdo' }),
          challenge({ code: 'B', name: 'Mensuel', period: 'MONTH' }),
        ]}
      />,
    )

    expect(
      within(screen.getByRole('region', { name: 'Cette semaine' })).getByText('Hebdo'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Ce mois-ci' })).getByText('Mensuel'),
    ).toBeInTheDocument()
  })

  it('affiche l’avancement et accorde le singulier ou le pluriel', () => {
    render(<ChallengeList challenges={[challenge({ progress: 1, target: 3 })]} />)

    expect(screen.getByText(/1 \/ 3 séances/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: /Défi/ })).toBeInTheDocument()
  })

  it('plafonne la barre et le compteur à la cible, et marque le défi réussi', () => {
    render(
      <ChallengeList
        challenges={[challenge({ progress: 7, target: 3, completed: true, timesCompleted: 2 })]}
      />,
    )

    const card = screen.getByText('Défi').closest('li')
    expect(card).toHaveAttribute('data-completed', 'true')
    expect(screen.getByText(/3 \/ 3 séances/)).toBeInTheDocument()
    expect(screen.getByText(/Réussi · 2 fois/)).toBeInTheDocument()
  })

  it('formate les grands volumes en kilogrammes', () => {
    render(
      <ChallengeList
        challenges={[challenge({ metric: 'VOLUME_KG', target: 5000, progress: 1250 })]}
      />,
    )

    expect(screen.getByText(/1\s250 \/ 5\s000 kg/)).toBeInTheDocument()
  })

  it('annonce le nombre de jours restants', () => {
    render(<ChallengeList challenges={[challenge({ periodEnd: '2099-12-31' })]} />)

    expect(screen.getByText(/Encore \d+ jours/)).toBeInTheDocument()
  })
})

describe('daysLeft', () => {
  const now = new Date(2026, 10, 25, 15, 30)

  it('compte le jour courant', () => {
    expect(daysLeft('2026-11-30', now)).toBe(5)
  })

  it('ne devient jamais négatif', () => {
    expect(daysLeft('2026-11-01', now)).toBe(0)
  })
})
