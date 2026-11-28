import { screen } from '@testing-library/react'
import { type ReactElement } from 'react'

import { AiPage } from '@/features/ai/pages/ai-page'
import { BookingPage } from '@/features/booking/pages/booking-page'
import { CatalogPage } from '@/features/catalog/pages/catalog-page'
import { GamificationPage } from '@/features/gamification/pages/gamification-page'
import { PlanningPage } from '@/features/planning/pages/planning-page'
import { ProgramPage } from '@/features/program/pages/program-page'
import { StatsPage } from '@/features/stats/pages/stats-page'
import { TrainingPage } from '@/features/training/pages/training-page'
import { loginAs, renderWithProviders } from '@/test/utils'

import { accessibilityViolations } from './axe'

/**
 * Garde-fou contre les régressions simples : bouton ou liste déroulante sans nom accessible, champ sans
 * étiquette, rôle ou attribut ARIA invalide... Chaque page est rendue avec ses données de démonstration.
 */
const PAGES: Array<[string, ReactElement, string | RegExp]> = [
  ['Entraînements', <TrainingPage key="TrainingPage" />, 'Push day'],
  ['Programmes', <ProgramPage key="ProgramPage" />, 'Full body débutant'],
  ['Catalogue d’exercices', <CatalogPage key="CatalogPage" />, /./],
  ['Statistiques', <StatsPage key="StatsPage" />, /./],
  ['Progression', <GamificationPage key="GamificationPage" />, 'Badges'],
  ['Planning', <PlanningPage key="PlanningPage" />, /./],
  ['Réservations', <BookingPage key="BookingPage" />, /./],
  ['Coach IA', <AiPage key="AiPage" />, /./],
]

describe('accessibilité des pages (axe, WCAG A et AA)', () => {
  beforeEach(() => loginAs('ATHLETE'))

  it.each(PAGES)('%s : aucune violation', async (_name, page, ready) => {
    const { container } = renderWithProviders(page)
    // Attend que les donnees de demonstration soient affichees avant d'auditer.
    await screen.findAllByText(ready)

    expect(await accessibilityViolations(container)).toEqual([])
  })
})
