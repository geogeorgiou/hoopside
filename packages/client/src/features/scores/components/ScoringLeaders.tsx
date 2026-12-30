import { average } from '@hoopside/league'
import { seasonLeaders, shares } from '@hoopside/stats'

import { Card, CardFooter, CardTitle } from '@/components/ui/card'
import { RankedBar } from '@/features/league/components/RankedBar'
import { useLeague } from '@/features/league/hooks/use-league'

export function ScoringLeaders() {
  const league = useLeague()
  const leaders = seasonLeaders(league, 'points')
  const lengths = shares(leaders.map(({ averages }) => averages.points))
  return (
    <Card>
      <CardTitle>Scoring leaders</CardTitle>
      {leaders.map(({ name, teamId, averages }, index) => (
        <RankedBar
          key={name}
          teamId={teamId}
          name={name}
          value={average(averages.points)}
          share={lengths[index]}
          lead={index === 0}
        />
      ))}
      <CardFooter>
        Points per game, {league.minimumGames} games or more
      </CardFooter>
    </Card>
  )
}
