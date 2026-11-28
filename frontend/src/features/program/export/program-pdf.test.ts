import type { Program } from '../schemas'
import { buildProgramPdf } from './program-pdf'

function program(overrides: Partial<Program> = {}): Program {
  return {
    id: 'p1',
    ownerId: 'o',
    ownerName: 'Hugo Bernard',
    title: 'Prise de masse',
    description: 'Un programme pour débuter.',
    category: 'STRENGTH',
    level: 'INTERMEDIATE',
    visibility: 'PUBLIC',
    shareToken: null,
    averageRating: 0,
    ratingsCount: 0,
    mine: true,
    createdAt: '',
    updatedAt: '',
    days: [
      {
        id: 'd1',
        position: 0,
        name: 'Pectoraux',
        restDay: false,
        exercises: [
          {
            id: 'e1',
            exerciseId: 'x',
            exerciseName: 'Développé couché',
            position: 0,
            sets: 4,
            reps: '8-10',
            restSeconds: 90,
            notes: 'Descente lente',
          },
        ],
      },
      { id: 'd2', position: 1, name: 'Repos', restDay: true, exercises: [] },
    ],
    ...overrides,
  }
}

const rawOf = async (p: Program) =>
  new TextDecoder('latin1').decode(await (await buildProgramPdf(p)).arrayBuffer())

describe('buildProgramPdf', () => {
  it('produit un vrai PDF avec le titre, les jours et les exercices', async () => {
    const raw = await rawOf(program())

    expect(raw.startsWith('%PDF-')).toBe(true)
    expect(raw).toContain('Prise de masse')
    expect(raw).toContain('Jour 1 - Pectoraux')
    expect(raw).toContain('4 x 8-10')
    expect(raw).toContain('1 min 30 s')
    expect(raw).toContain('Jour de repos')
  })

  it('gère un programme sans jour ni description', async () => {
    const raw = await rawOf(program({ days: [], description: null }))

    expect(raw).toContain('aucun jour')
  })

  it('reste lisible avec un symbole non supporté dans le titre ou une note', async () => {
    const raw = await rawOf(program({ title: 'Force ★ 🏋', description: 'Objectif → progresser' }))

    expect(raw).toContain('Force *')
    expect(raw).toContain('Objectif -> progresser')
    expect(raw).not.toContain('\u0000F\u0000o')
  })

  it('range les jours et les exercices par position', async () => {
    const base = program()
    const raw = await rawOf(
      program({
        days: [
          { ...base.days[1]!, position: 1, name: 'Second' },
          { ...base.days[0]!, position: 0, name: 'Premier' },
        ],
      }),
    )

    expect(raw.indexOf('Jour 1 - Premier')).toBeGreaterThan(-1)
    expect(raw.indexOf('Jour 1 - Premier')).toBeLessThan(raw.indexOf('Jour 2 - Second'))
  })

  it('n’ajoute pas « Jour N » devant un jour qui porte déjà ce nom', async () => {
    const base = program()
    const raw = await rawOf(program({ days: [{ ...base.days[0]!, name: 'Jour 1' }] }))

    expect(raw).toContain('(Jour 1)')
    expect(raw).not.toContain('Jour 1 - Jour 1')
  })
})
