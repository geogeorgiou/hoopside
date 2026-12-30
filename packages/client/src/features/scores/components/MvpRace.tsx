import { average, shortDate } from '@hoopside/league'
import { mvpRace, shortName } from '@hoopside/stats'

import { Card, CardFooter, CardTitle } from '@/components/ui/card'
import { useHoopSide } from '@/features/agent/hooks/use-hoopside'
import { TeamBadge } from '@/features/league/components/TeamBadge'
import { useLeague } from '@/features/league/hooks/use-league'

/** The ranking, while there is one; pressing a name asks how that player is doing. */
export function MvpRace() {
  const { ask, busy } = useHoopSide()
  const league = useLeague()
  const { source, date } = league.mvpRace
  const race = mvpRace(league)
  if (race.length === 0) return null
  return (
    <Card className="gap-2.5">
      <CardTitle>MVP race</CardTitle>
      <ol>
        {race.map(({ name, teamId, averages }, index) => (
          <li key={name}>
            <button
              type="button"
              disabled={busy}
              onClick={() => ask(`How is ${shortName(league, name)} playing?`)}
              className="flex min-h-13 w-full items-center gap-3 text-left leading-tight font-medium hover:text-link"
            >
              <span className="w-4.5 display text-[1.625rem]">{index + 1}</span>
              <TeamBadge teamId={teamId} />
              <span className="min-w-0 flex-1">{name}</span>
              <span>
                <b>{average(averages.points)}</b>{' '}
                <span className="text-muted-foreground">PTS</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <CardFooter>
        By {source}
        {date ? `, ${shortDate(date)}` : null}
      </CardFooter>
    </Card>
  )
}
