const MS_PER_DAY = 86_400_000

/** Jours restants dans la periode (le jour courant compte), jamais negatif. */
export function daysLeft(periodEnd: string, now = new Date()) {
  const end = new Date(`${periodEnd}T00:00:00`)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(0, Math.round((end.getTime() - today.getTime()) / MS_PER_DAY))
}
