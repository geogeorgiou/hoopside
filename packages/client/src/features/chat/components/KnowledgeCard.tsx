import { latestDate, loadedDays, weekday } from '@hoopside/league'

import { Card, CardFooter, CardTitle } from '@/components/ui/card'
import { useAgentMode } from '@/features/agent/hooks/use-agent-mode'
import { LastUpdate } from '@/features/league/components/LastUpdate'
import { useLeague } from '@/features/league/hooks/use-league'

/** What can be asked about, and how old it is. */
export function KnowledgeCard() {
  const mode = useAgentMode()
  const league = useLeague()
  const facts = [
    `${league.games.length} games ${loadedDays(league)}`,
    `Standings and season averages for all ${league.teams.length} teams`,
    `Season averages for ${league.players.length} top scorers`,
    `Game leaders from ${weekday(latestDate(league))}`,
  ]
  return (
    <Card>
      <CardTitle>What the agent knows</CardTitle>
      <ul className="flex list-disc flex-col gap-1.5 pl-5">
        {facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      <CardFooter>
        From {league.origin.source}. <LastUpdate />. Finished games only.
        {mode === 'demo' ? ' Answers come from a scripted demo model.' : null}
      </CardFooter>
    </Card>
  )
}
