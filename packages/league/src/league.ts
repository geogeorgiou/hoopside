import { counted, daysBetween } from './format'
import type { Conference, Game, GameLeader, League, Side, Team } from './schema'

/** Where the days in a live league begin and end. */
const LEAGUE_TIME_ZONE = 'America/New_York'

/** The days with games, oldest first. */
export function gameDates({ games }: League): string[] {
  return [...new Set(games.map(({ date }) => date))].toSorted()
}

/** The last day with games, the only one with game leaders. */
export function latestDate(league: League): string {
  return gameDates(league).at(-1) ?? ''
}

/** The loaded days in words: "from December 27 to 29". */
export function loadedDays(league: League): string {
  return daysBetween(gameDates(league)[0], latestDate(league))
}

/** The day standings and averages were read, as the league counts days. */
export function updatedOn({ origin }: League): string {
  if (origin.kind === 'saved') return origin.savedOn
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: LEAGUE_TIME_ZONE,
  }).format(new Date(origin.updatedAt))
}

/** Who counted the teams' averages: the saved copy has them from elsewhere. */
export function teamAveragesSource({ origin }: League): string {
  return origin.kind === 'saved'
    ? (origin.teamAveragesSource ?? origin.source)
    : origin.source
}

export function findTeam({ teams }: League, id: string): Team | undefined {
  return teams.find((team) => team.id === id)
}

/** A team the data itself refers to, so not finding it is a bug. */
export function getTeam(league: League, id: string): Team {
  const team = findTeam(league, id)
  if (!team) throw new Error(`No team ${id}`)
  return team
}

export function findGame({ games }: League, id: string): Game | undefined {
  return games.find((game) => game.id === id)
}

export function gamesOn({ games }: League, date: string): Game[] {
  return games.filter((game) => game.date === date)
}

export function standings({ teams }: League, conference: Conference): Team[] {
  return teams
    .filter((team) => team.conference === conference)
    .toSorted((a, b) => a.seed - b.seed)
}

export function recordOf({ wins, losses }: Team): string {
  return `${wins}-${losses}`
}

export function winnerOf({ away, home }: Game): Side {
  return home.score > away.score ? home : away
}

export function loserOf({ away, home }: Game): Side {
  return home.score > away.score ? away : home
}

export function marginOf({ away, home }: Game): number {
  return Math.abs(home.score - away.score)
}

/** "18 points, 15 rebounds and 7 assists". */
export function describeLine({
  points,
  rebounds,
  assists,
}: GameLeader): string {
  return `${counted(points, 'point')}, ${counted(rebounds, 'rebound')} and ${counted(assists, 'assist')}`
}

/** What happened, in one line. */
export function headlineOf(league: League, game: Game): string {
  const [winner, loser] = [winnerOf(game), loserOf(game)]
  return (
    game.headline ??
    `${getTeam(league, winner.teamId).name} beat ${getTeam(league, loser.teamId).name} by ${marginOf(game)}`
  )
}

/** The winner's leader when there is one, else the score. */
export function storyOf(league: League, game: Game): string {
  if (game.story) return game.story
  const [winner, loser] = [winnerOf(game), loserOf(game)]
  const name = getTeam(league, winner.teamId).name
  const moved = (who: string) =>
    winner.record ? ` ${who} moved to ${winner.record}.` : ''
  return winner.leader
    ? `${winner.leader.name} had ${describeLine(winner.leader)}.${moved(`The ${name}`)}`
    : `${name} ${winner.score}, ${getTeam(league, loser.teamId).name} ${loser.score}.${moved(name)}`
}

/** One player's line in one game. Only each team's leader is loaded. */
export interface GameLine extends GameLeader {
  teamId: string
  gameId: string
}

export function linesIn({ id, away, home }: Game): GameLine[] {
  return [away, home].flatMap(({ teamId, leader }) =>
    leader ? [{ ...leader, teamId, gameId: id }] : [],
  )
}
