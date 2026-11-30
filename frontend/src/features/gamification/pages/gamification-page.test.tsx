import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'

import { server } from '@/mocks/node'
import { loginAs, renderWithProviders } from '@/test/utils'

import { GamificationPage } from './gamification-page'

describe('GamificationPage', () => {
  beforeEach(() => loginAs('ATHLETE'))

  it('affiche le niveau, l’expérience et la progression', async () => {
    renderWithProviders(<GamificationPage />)

    expect(await screen.findByText('80 XP')).toBeInTheDocument()
    expect(screen.getByText('Expérience')).toBeInTheDocument()
    expect(screen.getByText(/120 XP avant le niveau 3/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: /niveau suivant/i })).toBeInTheDocument()
  })

  it('distingue les badges obtenus des badges verrouillés', async () => {
    renderWithProviders(<GamificationPage />)

    const earned = (await screen.findByText('Première séance')).closest('li')
    const locked = screen.getByText('Mois de fer').closest('li')

    expect(earned).toHaveAttribute('data-earned', 'true')
    expect(locked).toHaveAttribute('data-earned', 'false')
    expect(screen.getByText('1 sur 8 obtenus.')).toBeInTheDocument()
  })

  it('met en évidence la ligne de l’utilisateur dans le classement', async () => {
    renderWithProviders(<GamificationPage />)

    const you = (await screen.findByText('(vous)')).closest('tr')

    expect(you).not.toBeNull()
    expect(within(you as HTMLElement).getByText('80')).toBeInTheDocument()
  })

  it('invite à s’entraîner quand le classement est vide', async () => {
    server.use(http.get('*/api/gamification/leaderboard', () => HttpResponse.json([])))
    renderWithProviders(<GamificationPage />)

    expect(await screen.findByText(/personne n'a encore gagné/i)).toBeInTheDocument()
  })

  it('présente les défis de la période avec leur avancement', async () => {
    renderWithProviders(<GamificationPage />)

    expect(await screen.findByText('Trois dans la semaine')).toBeInTheDocument()
    expect(screen.getByText('Cinq tonnes')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Ce mois-ci' })).toBeInTheDocument()
    expect(screen.getAllByRole('progressbar').length).toBeGreaterThan(6)
  })

  it('signale clairement que les défis sont indisponibles, avec un bouton pour réessayer', async () => {
    server.use(
      http.get('*/api/gamification/challenges', () =>
        HttpResponse.json({ title: 'Erreur' }, { status: 500 }),
      ),
    )
    renderWithProviders(<GamificationPage />)

    expect(await screen.findByText(/défis sont indisponibles/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument()
    // Le reste de la page reste utilisable.
    expect(screen.getByText('Badges')).toBeInTheDocument()
  })
})
