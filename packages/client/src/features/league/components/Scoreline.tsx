import { findTeam } from '@hoopside/league'
import { cn } from 'cn'

import { useLeague } from '../hooks/use-league'
import { TeamBadge } from './TeamBadge'

interface ScoreSide {
  teamId: string
  score: number
  record?: string
}

interface ScorelineProps {
  away: ScoreSide
  home: ScoreSide
}

/** A final score as every card shows it: badge, score, score, badge. */
export function Scoreline({ away, home }: ScorelineProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 text-center sm:gap-2.5">
      <TeamSide {...away} />
      <p className="flex items-center gap-2.5 display text-[2.125rem] leading-none">
        <Points won={away.score > home.score}>{away.score}</Points>
        <span className="font-sans text-[0.9375rem] font-medium text-muted-foreground">
          Final
        </span>
        <Points won={home.score > away.score}>{home.score}</Points>
      </p>
      <TeamSide {...home} />
    </div>
  )
}

function TeamSide({ teamId, record }: ScoreSide) {
  const league = useLeague()
  return (
    <div className="flex flex-col items-center gap-1">
      <TeamBadge teamId={teamId} size="lg" />
      <span className="text-sm leading-tight font-bold">
        {findTeam(league, teamId)?.name ?? teamId}
      </span>
      <span className="text-[0.9375rem] text-muted-foreground">{record}</span>
    </div>
  )
}

export function Points({ won, children }: { won: boolean; children: number }) {
  return <span className={cn(!won && 'text-muted-foreground')}>{children}</span>
}
