import { gamesOn, getTeam, linesIn, storyOf } from '@hoopside/league'
import type { Game } from '@hoopside/league'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { QuestionLink } from '@/features/agent/components/QuestionLink'
import { questionAbout } from '@/features/agent/utils/questions'
import { Scoreline } from '@/features/league/components/Scoreline'
import { useLeague } from '@/features/league/hooks/use-league'

import { DayPicker } from './DayPicker'

/** How many games show before "Show all". */
const FIRST = 5

/** One day's games, and the way to other days. */
export function GameList({ date }: { date: string }) {
  return (
    <section aria-labelledby="games-title" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 id="games-title" className="display text-3xl">
          Games and scores
        </h2>
        <DayPicker date={date} />
      </div>
      <Games key={date} date={date} />
    </section>
  )
}

/** Give it the date as its key, so each day starts short. */
function Games({ date }: { date: string }) {
  const [all, setAll] = useState(false)
  const games = gamesOn(useLeague(), date)

  return (
    <>
      {(all ? games : games.slice(0, FIRST)).map((game) => (
        <GameCard key={game.id} game={game} />
      ))}
      {!all && games.length > FIRST ? (
        <Button
          variant="outline"
          className="self-start"
          onClick={() => setAll(true)}
        >
          Show all {games.length} games
        </Button>
      ) : null}
    </>
  )
}

function GameCard({ game }: { game: Game }) {
  const league = useLeague()
  const { away, home } = game
  const leaders = linesIn(game)
  return (
    <article className="flex flex-wrap items-center gap-x-8 gap-y-4.5 rounded-card bg-card px-5 py-4.5">
      <div className="flex-[1_1_280px]">
        <Scoreline away={away} home={home} />
      </div>
      <div className="min-w-0 flex-[1_1_300px]">
        {leaders.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Game leaders</TableHead>
                <TableHead numeric>PTS</TableHead>
                <TableHead numeric>REB</TableHead>
                <TableHead numeric>AST</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leaders.map(({ name, points, rebounds, assists }) => (
                <TableRow key={name}>
                  <TableCell>{name}</TableCell>
                  <TableCell numeric>{points}</TableCell>
                  <TableCell numeric>{rebounds}</TableCell>
                  <TableCell numeric>{assists}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p>{storyOf(league, game)}</p>
        )}
        <QuestionLink
          question={questionAbout(league, game)}
          label={`Ask about ${getTeam(league, away.teamId).name} at ${getTeam(league, home.teamId).name}`}
        >
          Ask about this game
        </QuestionLink>
      </div>
    </article>
  )
}
