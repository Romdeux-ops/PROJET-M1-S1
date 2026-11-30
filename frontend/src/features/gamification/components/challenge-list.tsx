import { CheckCircle2, Target, Timer } from 'lucide-react'

import { Stagger, StaggerItem } from '@/components/motion/stagger'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

import type { Challenge, ChallengeMetric } from '../schemas'
import { daysLeft } from '../challenge-utils'

const UNITS: Record<ChallengeMetric, { one: string; many: string }> = {
  SESSIONS: { one: 'séance', many: 'séances' },
  TRAINING_DAYS: { one: 'jour', many: 'jours' },
  SETS: { one: 'série', many: 'séries' },
  VOLUME_KG: { one: 'kg', many: 'kg' },
}

const number = new Intl.NumberFormat('fr-FR')

function unitOf(challenge: Challenge, value: number) {
  const unit = UNITS[challenge.metric]
  return value > 1 ? unit.many : unit.one
}

function Remaining({ challenge }: { challenge: Challenge }) {
  const days = daysLeft(challenge.periodEnd)
  if (challenge.completed) {
    return (
      <span className="inline-flex items-center gap-1 font-medium text-foreground">
        <CheckCircle2 className="size-3.5 text-success" /> Réussi
        {challenge.timesCompleted > 1 ? ` · ${challenge.timesCompleted} fois` : ''}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1">
      <Timer className="size-3.5" />
      {days <= 1 ? 'Dernier jour' : `Encore ${days} jours`}
    </span>
  )
}

function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const percent = Math.min(100, Math.round((challenge.progress / challenge.target) * 100))
  const shown = Math.min(challenge.progress, challenge.target)

  return (
    <StaggerItem
      as="li"
      data-completed={challenge.completed}
      className={cn(
        'space-y-3 rounded-xl border p-4 transition-all',
        challenge.completed
          ? 'border-success/40 bg-success/5'
          : 'bg-card hover:border-primary/40 hover:shadow-md motion-safe:hover:-translate-y-0.5',
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-lg',
            challenge.completed ? 'bg-success/15 text-success' : 'bg-accent text-accent-foreground',
          )}
        >
          {challenge.completed ? (
            <CheckCircle2 className="size-5" />
          ) : (
            <Target className="size-5" />
          )}
        </span>
        <div className="min-w-0">
          <p className="font-medium">{challenge.name}</p>
          <p className="text-sm text-muted-foreground">{challenge.description}</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <Progress value={percent} aria-label={`Progression : ${challenge.name}`} />
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            {number.format(shown)} / {number.format(challenge.target)}{' '}
            {unitOf(challenge, challenge.target)}
          </span>
          <Remaining challenge={challenge} />
        </div>
      </div>
    </StaggerItem>
  )
}

/** Defis de la semaine puis du mois, avec leur avancement. */
export function ChallengeList({ challenges }: { challenges: Challenge[] }) {
  const groups = [
    { title: 'Cette semaine', items: challenges.filter((c) => c.period === 'WEEK') },
    { title: 'Ce mois-ci', items: challenges.filter((c) => c.period === 'MONTH') },
  ].filter((group) => group.items.length > 0)

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.title} aria-label={group.title} className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">{group.title}</h3>
          <Stagger as="ul" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {group.items.map((challenge) => (
              <ChallengeCard key={challenge.code} challenge={challenge} />
            ))}
          </Stagger>
        </section>
      ))}
    </div>
  )
}
