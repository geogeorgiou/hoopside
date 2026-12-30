import {
  gamesOn,
  getTeam,
  shortDate,
  shortWeekday,
  winnerOf,
} from '@hoopside/league'
import type { Game, Side } from '@hoopside/league'
import { Link, useLocation, useSearch } from '@tanstack/react-router'
import { cn } from 'cn'

import { useHoopSide } from '@/features/agent/hooks/use-hoopside'
import { questionAbout } from '@/features/agent/utils/questions'
import { TeamBadge } from '@/features/league/components/TeamBadge'
import { useLeague } from '@/features/league/hooks/use-league'
import { selectGame } from '@/features/scores/utils/selection'

const TILE =
  'flex w-[178px] shrink-0 flex-col gap-1.5 rounded-[3px] bg-card py-2 pr-2 pl-2.5 text-[0.9375rem] leading-tight font-medium transition-colors hover:bg-muted aria-[current]:bg-muted disabled:pointer-events-none'

/**
 * The day's scores along the top. On the Scores screen a game opens; on the
 * Agent screen the agent is asked about it.
 */
export function ScoreStrip() {
  const onAgent = useLocation({
    select: ({ pathname }) => pathname === '/agent',
  })
  const league = useLeague()
  const { date, game: selected } = selectGame(
    league,
    useSearch({ strict: false }),
  )
  const { ask, busy } = useHoopSide()

  return (
    <section
      aria-label="Recent scores"
      className="flex gap-1.5 overflow-x-auto bg-strip p-1.5"
    >
      <p className="flex w-[58px] shrink-0 flex-col items-center justify-center leading-tight font-bold">
        {shortWeekday(date)}
        <span className="text-[0.9375rem] font-normal">{shortDate(date)}</span>
      </p>
      {gamesOn(league, date).map((game) =>
        onAgent ? (
          <button
            key={game.id}
            type="button"
            disabled={busy}
            onClick={() => ask(questionAbout(league, game))}
            className={cn(TILE, 'text-left')}
          >
            <Tile game={game} />
          </button>
        ) : (
          <Link
            key={game.id}
            to="/"
            search={{ date, game: game.id }}
            activeProps={{ 'aria-current': undefined }}
            aria-current={game.id === selected.id ? 'true' : undefined}
            className={TILE}
          >
            <Tile game={game} />
          </Link>
        ),
      )}
    </section>
  )
}

function Tile({ game }: { game: Game }) {
  const winner = winnerOf(game)
  return (
    <>
      <span className="text-sm text-muted-foreground">Final</span>
      <TileSide side={game.away} won={winner === game.away} />
      <TileSide side={game.home} won={winner === game.home} />
    </>
  )
}

function TileSide({ side, won }: { side: Side; won: boolean }) {
  const league = useLeague()
  return (
    <span
      className={cn(
        'flex w-full items-center gap-2',
        !won && 'text-muted-foreground',
      )}
    >
      <TeamBadge teamId={side.teamId} size="xs" />
      <span className="min-w-0 flex-1 whitespace-nowrap">
        {getTeam(league, side.teamId).name}
      </span>
      <span className="font-bold">{side.score}</span>
      <span
        aria-hidden
        className={cn(
          'border-[5px] border-l-0 border-transparent',
          won && 'border-r-current',
        )}
      />
    </span>
  )
}
