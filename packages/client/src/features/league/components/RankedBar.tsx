import { cn } from 'cn'

import { TeamBadge } from './TeamBadge'

interface RankedBarProps {
  teamId: string
  name: string
  value: string
  /** Length against the largest value, 0 to 100. */
  share: number
  /** The leader's bar is orange. */
  lead: boolean
}

/** One entry in a ranking: who, how much, and a bar to compare by eye. */
export function RankedBar({
  teamId,
  name,
  value,
  share,
  lead,
}: RankedBarProps) {
  return (
    <div className="flex items-center gap-2.5">
      <TeamBadge teamId={teamId} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="flex justify-between gap-2">
          <span>{name}</span>
          <span className="font-bold tabular-nums">{value}</span>
        </p>
        <div
          aria-hidden
          className={cn('mt-1 h-1.5', lead ? 'bg-primary' : 'bg-bar')}
          style={{ width: `${share}%` }}
        />
      </div>
    </div>
  )
}
