/** Un badge du catalogue ; `awardedAt` est nul tant qu'il n'est pas gagne. */
export interface Badge {
  id: string
  code: string
  name: string
  description: string
  threshold: number
  awardedAt: string | null
}

/** Reponse de GET /api/gamification/me. */
export interface GamificationProfile {
  xp: number
  level: number
  /** XP a partir duquel le niveau courant commence. */
  levelStartXp: number
  /** XP a atteindre pour passer au niveau suivant. */
  nextLevelXp: number
  badges: Badge[]
}

export interface LeaderboardEntry {
  rank: number
  userId: string
  displayName: string
  xp: number
  level: number
  /** Vrai pour la ligne de l'utilisateur connecte. */
  you: boolean
}

export type ChallengeMetric = 'SESSIONS' | 'TRAINING_DAYS' | 'SETS' | 'VOLUME_KG'
export type ChallengePeriod = 'WEEK' | 'MONTH'

/** Un defi de la periode en cours (GET /api/gamification/challenges). */
export interface Challenge {
  code: string
  name: string
  description: string
  metric: ChallengeMetric
  period: ChallengePeriod
  target: number
  /** Valeur atteinte sur la periode ; peut depasser la cible. */
  progress: number
  completed: boolean
  completedAt: string | null
  /** Premier jour de la periode (ISO yyyy-mm-dd). */
  periodStart: string
  /** Premier jour de la periode suivante (borne exclusive). */
  periodEnd: string
  /** Nombre de periodes ou le defi a deja ete reussi. */
  timesCompleted: number
}
