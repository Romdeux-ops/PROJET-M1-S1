import type { AthleteComparisonRow } from './schemas'

export type ComparisonMetricKey = 'sessions' | 'volume' | 'adherence' | 'streak'

export interface ComparisonMetric {
  key: ComparisonMetricKey
  label: string
  /** Valeur comparee ; null quand elle n'existe pas pour cet athlete (ex. aucune seance planifiee). */
  value: (row: AthleteComparisonRow) => number | null
  format: (value: number) => string
}

const number = new Intl.NumberFormat('fr-FR')

export const COMPARISON_METRICS: ComparisonMetric[] = [
  {
    key: 'sessions',
    label: 'Séances',
    value: (row) => row.sessions,
    format: (value) => `${number.format(value)} séance${value > 1 ? 's' : ''}`,
  },
  {
    key: 'volume',
    label: 'Volume',
    value: (row) => row.volumeKg,
    format: (value) => `${number.format(Math.round(value))} kg`,
  },
  {
    key: 'adherence',
    label: 'Assiduité',
    value: (row) => row.adherencePercent,
    format: (value) => `${Math.round(value)} %`,
  },
  {
    key: 'streak',
    label: 'Série en cours',
    value: (row) => row.currentStreakDays,
    format: (value) => `${number.format(value)} jour${value > 1 ? 's' : ''}`,
  },
]

export interface RankedRow {
  row: AthleteComparisonRow
  value: number | null
  /** Rang (1 = en tete) ; les ex aequo partagent le meme rang ; null sans valeur. */
  rank: number | null
  /** Part de la plus grande valeur, 0 a 100, pour la longueur de la barre. */
  percentOfBest: number
}

/** Classe les athletes sur une metrique ; ceux sans valeur passent en dernier, sans rang. */
export function rankRows(rows: AthleteComparisonRow[], metric: ComparisonMetric): RankedRow[] {
  const withValue = rows
    .map((row) => ({ row, value: metric.value(row) }))
    .sort((a, b) => {
      if (a.value === null || b.value === null)
        return Number(a.value === null) - Number(b.value === null)
      return b.value - a.value || a.row.athlete.lastName.localeCompare(b.row.athlete.lastName, 'fr')
    })
  const best = Math.max(0, ...withValue.map((entry) => entry.value ?? 0))
  let previous: number | null = null
  let previousRank = 0
  return withValue.map((entry, index) => {
    if (entry.value === null) return { ...entry, rank: null, percentOfBest: 0 }
    const rank = entry.value === previous ? previousRank : index + 1
    previous = entry.value
    previousRank = rank
    return { ...entry, rank, percentOfBest: best > 0 ? Math.round((entry.value / best) * 100) : 0 }
  })
}

/** Evolution du volume par rapport a la periode precedente, en %, ou null sans base de comparaison. */
export function volumeTrendPercent(row: AthleteComparisonRow): number | null {
  if (row.previousVolumeKg <= 0) return null
  return Math.round(((row.volumeKg - row.previousVolumeKg) / row.previousVolumeKg) * 100)
}
