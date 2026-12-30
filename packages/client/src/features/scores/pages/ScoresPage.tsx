import { shortDate, weekday } from '@hoopside/league'
import { getRouteApi } from '@tanstack/react-router'

import { useLeague } from '@/features/league/hooks/use-league'

import { AskCard } from '../components/AskCard'
import { FeaturedGame } from '../components/FeaturedGame'
import { GameList } from '../components/GameList'
import { MvpRace } from '../components/MvpRace'
import { ScoringLeaders } from '../components/ScoringLeaders'
import { Standings } from '../components/Standings'
import { selectGame } from '../utils/selection'

const Route = getRouteApi('/')

export function ScoresPage() {
  const league = useLeague()
  const { date, game, missing } = selectGame(league, Route.useSearch())
  return (
    <>
      <div className="flex min-w-0 flex-col gap-8">
        {missing ? (
          <p role="status">
            There are no scores for that link. Showing {weekday(date)},{' '}
            {shortDate(date)} instead.
          </p>
        ) : null}
        <FeaturedGame game={game} />
        <GameList date={date} />
      </div>
      <aside className="flex min-w-0 flex-col gap-5">
        <AskCard />
        <MvpRace />
        <ScoringLeaders />
        <Standings />
      </aside>
    </>
  )
}
