import {
  LINE_STATS,
  STATS,
  TEAM_STATS,
  gamesOn,
  linesIn,
  marginOf,
  standings,
  winnerOf,
} from '@hoopside/league'
import type {
  Conference,
  Game,
  GameLine,
  League,
  LineStat,
  Player,
  Stat,
  Team,
  TeamStat,
} from '@hoopside/league'

/** How many rows a ranking shows. */
const TOP = 5

/** Season leaders among the loaded players who have played enough games. */
export function seasonLeaders(
  { players, minimumGames }: League,
  stat: Stat,
  count = TOP,
): Player[] {
  return players
    .filter(({ games }) => games >= minimumGames)
    .toSorted((a, b) => b.averages[stat] - a.averages[stat])
    .slice(0, count)
}

/** The best game leaders of one day in one stat. */
export function dayLeaders(
  league: League,
  date: string,
  stat: LineStat,
  count = TOP,
): GameLine[] {
  return gamesOn(league, date)
    .flatMap(linesIn)
    .toSorted((a, b) => b[stat] - a[stat])
    .slice(0, count)
}

/** Points, rebounds and assists added together. */
export function lineTotal(line: GameLine): number {
  return LINE_STATS.reduce((sum, stat) => sum + line[stat], 0)
}

export function bestLines(
  league: League,
  date: string,
  count = TOP,
): GameLine[] {
  return gamesOn(league, date)
    .flatMap(linesIn)
    .toSorted((a, b) => lineTotal(b) - lineTotal(a))
    .slice(0, count)
}

export interface ComparedStat {
  stat: Stat
  left: number
  right: number
}

export interface Comparison {
  left: Player
  right: Player
  stats: ComparedStat[]
  /** How many stats each side is ahead in; a tie counts for neither. */
  leftLeads: number
  rightLeads: number
}

export function comparePlayers(left: Player, right: Player): Comparison {
  const stats = STATS.map((stat) => ({
    stat,
    left: left.averages[stat],
    right: right.averages[stat],
  }))
  return {
    left,
    right,
    stats,
    leftLeads: stats.filter((row) => row.left > row.right).length,
    rightLeads: stats.filter((row) => row.right > row.left).length,
  }
}

export interface ComparedTeamStat {
  stat: TeamStat
  left: number
  right: number
  /** Places in the league's range, `LOWEST_SHARE` to 100. */
  leftShare: number
  rightShare: number
}

export interface TeamComparison {
  left: Team
  right: Team
  stats: ComparedTeamStat[]
  /** How many stats each side is ahead in; a tie counts for neither. */
  leftLeads: number
  rightLeads: number
}

export function hasPlayed({ wins, losses }: Team): boolean {
  return wins + losses > 0
}

/** Two teams that have played, measured against every team that has. */
export function compareTeams(
  { teams }: League,
  left: Team,
  right: Team,
): TeamComparison {
  const played = teams.filter(hasPlayed)
  const stats = TEAM_STATS.map((stat) => {
    const share = rangeShare(played.map(({ averages }) => averages[stat]))
    return {
      stat,
      left: left.averages[stat],
      right: right.averages[stat],
      leftShare: share(left.averages[stat]),
      rightShare: share(right.averages[stat]),
    }
  })
  return {
    left,
    right,
    stats,
    leftLeads: stats.filter((row) => row.left > row.right).length,
    rightLeads: stats.filter((row) => row.right > row.left).length,
  }
}

export function mvpRace({ mvpRace: { names }, players }: League): Player[] {
  return names.flatMap(
    (name) => players.find((player) => player.name === name) ?? [],
  )
}

export function winShare({ wins, losses }: Team): number {
  return wins / Math.max(wins + losses, 1)
}

/** The best records: in one conference by seed, or across the league. */
export function bestRecords(
  league: League,
  conference?: Conference,
  count = 8,
): Team[] {
  const teams = conference
    ? standings(league, conference)
    : league.teams.toSorted((a, b) => winShare(b) - winShare(a))
  return teams.slice(0, count)
}

function newestFirst(games: readonly Game[]): Game[] {
  return games.toSorted((a, b) => b.date.localeCompare(a.date))
}

/** The smallest margins, newest first among equals. */
export function closestGames(games: readonly Game[], count = 4): Game[] {
  return newestFirst(games)
    .toSorted((a, b) => marginOf(a) - marginOf(b))
    .slice(0, count)
}

/** The largest margins, newest first among equals. */
export function biggestWins(games: readonly Game[], count = 4): Game[] {
  return newestFirst(games)
    .toSorted((a, b) => marginOf(b) - marginOf(a))
    .slice(0, count)
}

function bestLineTotal(game: Game): number {
  return Math.max(0, ...linesIn(game).map(lineTotal))
}

/**
 * The day's top games: the ones picked by hand, or else the closest, with the
 * biggest line settling ties.
 */
export function topGames(league: League, date: string, count = 4): Game[] {
  const games = gamesOn(league, date)
  const featured = games
    .filter((game) => game.featured !== undefined)
    .toSorted((a, b) => (a.featured ?? 0) - (b.featured ?? 0))
  const ranked = games.toSorted(
    (a, b) => marginOf(a) - marginOf(b) || bestLineTotal(b) - bestLineTotal(a),
  )
  return (featured.length > 0 ? featured : ranked).slice(0, count)
}

/** A team's games, newest first. */
export function gamesOf({ games }: League, teamId: string): Game[] {
  return newestFirst(games).filter(
    ({ away, home }) => away.teamId === teamId || home.teamId === teamId,
  )
}

export function winsIn(games: readonly Game[], teamId: string): number {
  return games.filter((game) => winnerOf(game).teamId === teamId).length
}

/** Every time two teams met, newest first. */
export function gamesBetween(
  league: League,
  one: string,
  other: string,
): Game[] {
  return gamesOf(league, one).filter(
    ({ away, home }) => away.teamId === other || home.teamId === other,
  )
}

/** A player's line on one day, if they led their team. */
export function lineOn(
  league: League,
  date: string,
  name: string,
): GameLine | undefined {
  return gamesOn(league, date)
    .flatMap(linesIn)
    .find((line) => line.name === name)
}

/**
 * Bar lengths for a ranking, 0 to 100, against its largest value. A bar stays
 * honest this way: it starts at zero, and twice the value is twice the length.
 */
export function shares(values: readonly number[]): number[] {
  const max = Math.max(...values, 0)
  return values.map((value) => (max > 0 ? (value / max) * 100 : 0))
}

/** Where the lowest value of a range is drawn, so no shape shrinks to a dot. */
export const LOWEST_SHARE = 20

/**
 * Places a value between the lowest and the highest, `LOWEST_SHARE` to 100.
 * For averages too close together to tell apart when measured from zero.
 */
export function rangeShare(
  values: readonly number[],
): (value: number) => number {
  const [low, high] = [Math.min(...values), Math.max(...values)]
  return (value) =>
    high > low
      ? LOWEST_SHARE + ((value - low) / (high - low)) * (100 - LOWEST_SHARE)
      : 100
}
