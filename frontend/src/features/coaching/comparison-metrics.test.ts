import { COMPARISON_METRICS, rankRows, volumeTrendPercent } from './comparison-metrics'
import type { AthleteComparisonRow } from './schemas'

function row(name: string, overrides: Partial<AthleteComparisonRow> = {}): AthleteComparisonRow {
  return {
    athlete: { id: name, firstName: name, lastName: name, avatarUrl: null },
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

const [sessions, volume, adherence] = COMPARISON_METRICS

describe('rankRows', () => {
  it('classe du plus grand au plus petit et proportionne les barres au meilleur', () => {
    const ranked = rankRows(
      [row('B', { sessions: 5 }), row('A', { sessions: 10 }), row('C', { sessions: 0 })],
      sessions!,
    )

    expect(ranked.map((r) => r.row.athlete.id)).toEqual(['A', 'B', 'C'])
    expect(ranked.map((r) => r.rank)).toEqual([1, 2, 3])
    expect(ranked.map((r) => r.percentOfBest)).toEqual([100, 50, 0])
  })

  it('donne le même rang aux ex aequo, puis saute le suivant', () => {
    const ranked = rankRows(
      [row('A', { sessions: 4 }), row('B', { sessions: 4 }), row('C', { sessions: 1 })],
      sessions!,
    )

    expect(ranked.map((r) => r.rank)).toEqual([1, 1, 3])
  })

  it('place en dernier, sans rang, ceux qui n’ont pas de valeur', () => {
    const ranked = rankRows(
      [
        row('A', { adherencePercent: null }),
        row('B', { adherencePercent: 40 }),
        row('C', { adherencePercent: 90 }),
      ],
      adherence!,
    )

    expect(ranked.map((r) => r.row.athlete.id)).toEqual(['C', 'B', 'A'])
    expect(ranked.map((r) => r.rank)).toEqual([1, 2, null])
    expect(ranked[2]!.percentOfBest).toBe(0)
  })

  it('ne divise pas par zéro quand personne n’a d’activité', () => {
    const ranked = rankRows([row('A'), row('B')], volume!)

    expect(ranked.map((r) => r.percentOfBest)).toEqual([0, 0])
    expect(ranked.map((r) => r.rank)).toEqual([1, 1])
  })

  it('départage à valeur égale par ordre alphabétique, de façon stable', () => {
    const ranked = rankRows([row('Zoé', { sessions: 3 }), row('Alice', { sessions: 3 })], sessions!)

    expect(ranked.map((r) => r.row.athlete.id)).toEqual(['Alice', 'Zoé'])
  })
})

describe('volumeTrendPercent', () => {
  it('compare au volume de la période précédente', () => {
    expect(volumeTrendPercent(row('A', { volumeKg: 1200, previousVolumeKg: 1000 }))).toBe(20)
    expect(volumeTrendPercent(row('A', { volumeKg: 500, previousVolumeKg: 1000 }))).toBe(-50)
  })

  it('n’invente pas de tendance sans période précédente', () => {
    expect(volumeTrendPercent(row('A', { volumeKg: 500, previousVolumeKg: 0 }))).toBeNull()
  })
})

describe('formatage', () => {
  it('accorde le pluriel et formate les grands nombres', () => {
    expect(sessions!.format(1)).toBe('1 séance')
    expect(sessions!.format(3)).toBe('3 séances')
    expect(volume!.format(12500)).toMatch(/12\s500 kg/)
    expect(adherence!.format(66.6)).toBe('67 %')
  })
})
