import {
  describeLine,
  getTeam,
  headlineOf,
  linesIn,
  storyOf,
  winnerOf,
} from '@hoopside/league'
import type { Game } from '@hoopside/league'
import { topGames } from '@hoopside/stats'
import { Link } from '@tanstack/react-router'

import { QuestionLink } from '@/features/agent/components/QuestionLink'
import { questionAbout } from '@/features/agent/utils/questions'
import { Points } from '@/features/league/components/Scoreline'
import { TeamBadge } from '@/features/league/components/TeamBadge'
import { useLeague } from '@/features/league/hooks/use-league'

/** The big panel: one game's story next to its star's number. */
export function FeaturedGame({ game }: { game: Game }) {
  const league = useLeague()
  const { away, home } = game
  return (
    <section
      aria-label="Featured game"
      className="overflow-hidden rounded-card bg-court"
    >
      <div className="flex flex-wrap-reverse">
        <div className="flex min-w-0 flex-[1_1_360px] flex-col items-start justify-center gap-4.5 p-[clamp(20px,3vw,36px)]">
          <p className="flex items-center gap-3 display text-[2rem] leading-none">
            <TeamBadge teamId={away.teamId} size="lg" />
            <Points won={away.score > home.score}>{away.score}</Points>
            <span className="font-sans text-base font-medium text-muted-foreground">
              Final
            </span>
            <Points won={home.score > away.score}>{home.score}</Points>
            <TeamBadge teamId={home.teamId} size="lg" />
          </p>
          <h1 className="display text-[clamp(34px,3.5vw,46px)] leading-[1.04] text-balance uppercase">
            {headlineOf(league, game)}
          </h1>
          <p className="max-w-[44ch] text-lg leading-normal">
            {storyOf(league, game)}
          </p>
          <QuestionLink
            variant="default"
            question={questionAbout(league, game)}
          >
            Ask about this game
          </QuestionLink>
        </div>
        <StarPanel game={game} />
      </div>
      <TopGames game={game} />
    </section>
  )
}

/** The winner's colours, half a court, and the number on their star's back. */
function StarPanel({ game }: { game: Game }) {
  const winner = winnerOf(game)
  const team = getTeam(useLeague(), winner.teamId)
  const star = linesIn(game).find((line) => line.teamId === winner.teamId)

  return (
    <div
      className="relative flex min-h-[clamp(210px,32vw,410px)] min-w-0 flex-[1_1_300px] flex-col justify-end overflow-hidden"
      style={{ background: team.color, color: team.ink }}
    >
      <svg
        aria-hidden
        viewBox="0 0 500 470"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-0 size-full"
      >
        <g
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.28"
          strokeWidth="5"
        >
          <path d="M170 0V190H330V0M190 190A60 60 0 0 0 310 190M30 0V140A237 237 0 0 0 470 140V0M220 40H280M210 40V52A40 40 0 0 0 290 52V40" />
          <circle cx="250" cy="52" r="9" />
        </g>
      </svg>
      <div className="relative px-6 py-5">
        {star?.jersey ? (
          <p
            aria-hidden
            className="-ml-1.5 display text-[clamp(120px,19vw,250px)] leading-[0.8]"
          >
            {star.jersey}
          </p>
        ) : (
          <TeamBadge teamId={team.id} size="hero" />
        )}
        <p className="mt-4.5 display text-[1.625rem]">
          {star ? star.name : team.name}
        </p>
        <p>{star ? describeLine(star) : winner.record}</p>
      </div>
    </div>
  )
}

function TopGames({ game: selected }: { game: Game }) {
  const league = useLeague()
  return (
    <nav
      aria-label="More top games"
      className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-x-3.5 px-5 pt-4 pb-4.5"
    >
      {topGames(league, selected.date).map((game) => (
        <Link
          key={game.id}
          to="/"
          search={{ date: game.date, game: game.id }}
          resetScroll={false}
          activeProps={{ 'aria-current': undefined }}
          aria-current={game.id === selected.id ? 'true' : undefined}
          className="min-h-18 border-t-4 border-rail py-3 leading-tight font-bold text-muted-foreground transition-colors hover:text-foreground aria-[current]:border-primary aria-[current]:text-foreground"
        >
          {headlineOf(league, game)}
        </Link>
      ))}
    </nav>
  )
}
