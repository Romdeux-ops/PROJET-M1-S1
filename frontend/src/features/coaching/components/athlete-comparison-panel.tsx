import { ArrowDownRight, ArrowUpRight, BarChart3, Lock, Minus } from 'lucide-react'
import { useState } from 'react'

import { EmptyState } from '@/components/empty-state'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn, initials } from '@/lib/utils'

import {
  COMPARISON_METRICS,
  rankRows,
  volumeTrendPercent,
  type ComparisonMetric,
} from '../comparison-metrics'
import { useAthleteComparison } from '../hooks/use-coaching'
import type { AthleteComparisonRow } from '../schemas'

const PERIODS = [2, 4, 8, 12] as const

function Trend({ row }: { row: AthleteComparisonRow }) {
  const percent = volumeTrendPercent(row)
  if (percent === null) {
    return <span className="text-xs text-muted-foreground">Pas de période précédente</span>
  }
  const Icon = percent > 0 ? ArrowUpRight : percent < 0 ? ArrowDownRight : Minus
  return (
    <span
      className="inline-flex items-center gap-0.5 text-xs text-muted-foreground tabular-nums"
      aria-label={`Volume ${percent >= 0 ? 'en hausse' : 'en baisse'} de ${Math.abs(percent)} % sur la période précédente`}
    >
      <Icon
        className={cn('size-3.5', percent > 0 && 'text-success', percent < 0 && 'text-destructive')}
      />
      {percent > 0 ? '+' : ''}
      {percent} %
    </span>
  )
}

function Ranking({ rows, metric }: { rows: AthleteComparisonRow[]; metric: ComparisonMetric }) {
  const ranked = rankRows(rows, metric)
  return (
    <ol className="space-y-3" aria-label={`Classement par ${metric.label.toLowerCase()}`}>
      {ranked.map(({ row, value, rank, percentOfBest }) => {
        const name = `${row.athlete.firstName} ${row.athlete.lastName}`
        return (
          <li
            key={row.athlete.id}
            className="grid grid-cols-[1.5rem_1fr] items-center gap-x-3 gap-y-1"
          >
            <span className="text-center text-sm font-semibold text-muted-foreground tabular-nums">
              {rank ?? '–'}
            </span>
            <div className="flex min-w-0 items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2">
                <Avatar size="sm">
                  {row.athlete.avatarUrl && <AvatarImage src={row.athlete.avatarUrl} alt={name} />}
                  <AvatarFallback className="bg-brand text-[10px] font-semibold text-white">
                    {initials(name)}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate text-sm font-medium">{name}</span>
              </span>
              <span className="shrink-0 text-sm font-medium tabular-nums">
                {value === null ? 'Aucune séance planifiée' : metric.format(value)}
              </span>
            </div>
            <span />
            <div className="flex items-center justify-between gap-3">
              <div
                role="progressbar"
                aria-label={`${name} : ${metric.label}`}
                aria-valuenow={percentOfBest}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-brand transition-[width] duration-500"
                  style={{ width: `${percentOfBest}%` }}
                />
              </div>
              {metric.key === 'volume' && <Trend row={row} />}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** Compare les athletes actifs du coach sur une periode : seances, volume, assiduite ou serie en cours. */
export function AthleteComparisonPanel() {
  const [weeks, setWeeks] = useState<number>(4)
  const [metricKey, setMetricKey] = useState<ComparisonMetric['key']>('sessions')
  const { data, isLoading, isError } = useAthleteComparison(weeks)
  const metric = COMPARISON_METRICS.find((m) => m.key === metricKey) ?? COMPARISON_METRICS[0]!

  return (
    <Card>
      <CardHeader>
        <CardTitle>Comparer mes athlètes</CardTitle>
        <CardDescription className="flex items-center gap-1.5">
          <Lock className="size-3.5 shrink-0" />
          Visible par vous seul : vos athlètes ne voient pas cette comparaison.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Critère de comparaison" className="flex flex-wrap gap-1.5">
            {COMPARISON_METRICS.map((m) => (
              <Button
                key={m.key}
                type="button"
                size="sm"
                variant={m.key === metricKey ? 'secondary' : 'ghost'}
                aria-pressed={m.key === metricKey}
                onClick={() => setMetricKey(m.key)}
              >
                {m.label}
              </Button>
            ))}
          </div>
          <div role="group" aria-label="Période" className="flex gap-1.5">
            {PERIODS.map((period) => (
              <Button
                key={period}
                type="button"
                size="sm"
                variant={period === weeks ? 'secondary' : 'ghost'}
                aria-pressed={period === weeks}
                onClick={() => setWeeks(period)}
              >
                {period} sem.
              </Button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : isError || !data ? (
          <p className="text-sm text-muted-foreground">
            La comparaison est indisponible pour le moment.
          </p>
        ) : data.athletes.length < 2 ? (
          <EmptyState
            icon={BarChart3}
            title="Il faut au moins deux athlètes à comparer"
            description="Invitez un autre athlète ou acceptez une demande de suivi : leur progression apparaîtra ici."
          />
        ) : (
          <Ranking rows={data.athletes} metric={metric} />
        )}
      </CardContent>
    </Card>
  )
}
