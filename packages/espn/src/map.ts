import type { Game, GameLeader, League, Player, Team } from '@hoopside/league'

import type {
  Averages,
  BoxScore,
  Event,
  Futures,
  Standings,
  TeamAverages,
} from './schema'

/** ESPN's codes where they differ from the league's three letters. */
const TEAM_CODES: Record<string, string> = {
  GS: 'GSW',
  NO: 'NOP',
  NY: 'NYK',
  SA: 'SAS',
  UTAH: 'UTA',
  WSH: 'WAS',
}

const FINAL = 'STATUS_FINAL'
const PRESEASON = 1

const OWN_NUMBERS = '0'

const TOP_SCORERS = 25
const RACE_LENGTH = 3
const MVP_BET = 'NBA - Regular Season MVP'
const BOOKMAKER = 'DraftKings'

function teamIdOf({ abbreviation }: { abbreviation: string }): string {
  return TEAM_CODES[abbreviation] ?? abbreviation
}

function oneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

function sideOf(
  { competitions: [{ competitors }] }: Event,
  at: 'home' | 'away',
) {
  const side = competitors.find(({ homeAway }) => homeAway === at)
  if (!side) throw new Error(`ESPN has no ${at} team for a game`)
  return side
}

/**
 * The finished games that count: no preseason, no postponed game, and no
 * All-Star game, which ESPN files under the regular season with teams of its
 * own.
 */
export function finishedGames(
  events: readonly Event[],
  teams: readonly Team[],
): Event[] {
  const known = new Set(teams.map(({ id }) => id))
  return events.filter(
    ({ season, status, competitions: [{ competitors }] }) =>
      status.type.name === FINAL &&
      season.type !== PRESEASON &&
      competitors.every(({ team }) => known.has(teamIdOf(team))),
  )
}

/** The full line of whoever ESPN names as a team's best player. */
function leaderOf(
  { leaders }: ReturnType<typeof sideOf>,
  { boxscore }: BoxScore,
): GameLeader | undefined {
  const best = leaders.find(({ name }) => name === 'rating')?.leaders.at(0)
  if (!best) return undefined
  for (const { names, athletes } of boxscore.players.flatMap(
    ({ statistics }) => statistics,
  )) {
    const row = athletes.find(({ athlete }) => athlete.id === best.athlete.id)
    if (!row || row.stats.length === 0) continue
    const count = (name: string) => Number(row.stats[names.indexOf(name)])
    return {
      name: row.athlete.displayName,
      jersey: row.athlete.jersey,
      points: count('PTS'),
      rebounds: count('REB'),
      assists: count('AST'),
    }
  }
  return undefined
}

/** ESPN dates games in UTC, so the league's day is worked out before this. */
export function toGame(event: Event, date: string, boxScore?: BoxScore): Game {
  const side = (at: 'home' | 'away') => {
    const found = sideOf(event, at)
    return {
      teamId: teamIdOf(found.team),
      score: Number(found.score),
      record: found.records.find(({ type }) => type === 'total')?.summary,
      leader: boxScore && leaderOf(found, boxScore),
    }
  }
  const [away, home] = [side('away'), side('home')]
  return {
    id: [date, away.teamId, home.teamId].join('-').toLowerCase(),
    date,
    away,
    home,
  }
}

/** Reads one row of a table whose headings ESPN sends apart from its values. */
function reader(
  headings: readonly { name: string; names: string[] }[],
  rows: readonly { name: string; values: (number | null)[] }[],
  owner: string,
) {
  return (category: string, name: string): number => {
    const names = headings.find((one) => one.name === category)?.names
    const values = rows.find((one) => one.name === category)?.values
    const found = values?.[names?.indexOf(name) ?? -1]
    if (found === undefined) throw new Error(`ESPN has no ${name} for ${owner}`)
    return found ?? 0
  }
}

const NOT_PLAYED: Team['averages'] = {
  points: 0,
  rebounds: 0,
  assists: 0,
  fieldGoals: 0,
  blocks: 0,
}

function readTeamAverages({
  categories,
  teams,
}: TeamAverages): Map<string, Team['averages']> {
  return new Map(
    teams.map(({ team, categories: rows }) => {
      const id = teamIdOf(team)
      const own = rows.filter(({ splitId }) => splitId === OWN_NUMBERS)
      const value = reader(categories, own, id)
      return [
        id,
        {
          points: oneDecimal(value('offensive', 'avgPoints')),
          rebounds: oneDecimal(value('general', 'avgRebounds')),
          assists: oneDecimal(value('offensive', 'avgAssists')),
          fieldGoals: oneDecimal(value('offensive', 'fieldGoalPct')),
          blocks: oneDecimal(value('defensive', 'avgBlocks')),
        },
      ]
    }),
  )
}

/** Our teams, with ESPN's place in the standings and season averages. */
export function toTeams(
  teams: readonly Team[],
  { children }: Standings,
  teamAverages: TeamAverages,
): Team[] {
  const averagesOf = readTeamAverages(teamAverages)
  const entries = new Map(
    children
      .flatMap(({ standings }) => standings.entries)
      .map(({ team, stats }) => [teamIdOf(team), stats]),
  )
  return teams.map((team) => {
    const value = (name: string) => {
      const found = entries.get(team.id)?.find((stat) => stat.name === name)
      if (found?.value === undefined) {
        throw new Error(`ESPN's standings have no ${name} for ${team.id}`)
      }
      return found.value
    }
    const standing = {
      seed: value('playoffSeed'),
      wins: value('wins'),
      losses: value('losses'),
      gamesBehind: value('gamesBehind'),
    }
    const hasPlayed = standing.wins + standing.losses > 0
    const averages = hasPlayed ? averagesOf.get(team.id) : NOT_PLAYED
    if (!averages) throw new Error(`ESPN has no averages for ${team.id}`)
    return { ...team, ...standing, averages }
  })
}

interface Rated {
  espnId: string
  player: Player
}

/** Everyone with an average and a team, best scorer first. */
function readAverages(
  { categories, athletes }: Averages,
  teams: readonly Team[],
): Rated[] {
  const known = new Set(teams.map(({ id }) => id))
  return athletes
    .flatMap(({ athlete, categories: rows }) => {
      const teamId = teamIdOf({ abbreviation: athlete.teamShortName ?? '' })
      if (!known.has(teamId)) return []
      const value = reader(categories, rows, athlete.displayName)
      const average = (category: string, name: string) =>
        oneDecimal(value(category, name))
      const player = {
        name: athlete.displayName,
        teamId,
        games: value('general', 'gamesPlayed'),
        averages: {
          points: average('offensive', 'avgPoints'),
          rebounds: average('general', 'avgRebounds'),
          assists: average('offensive', 'avgAssists'),
          fieldGoals: average('offensive', 'fieldGoalPct'),
          threes: average('offensive', 'avgThreePointFieldGoalsMade'),
          blocks: average('defensive', 'avgBlocks'),
        },
      }
      return [{ espnId: athlete.id, player }]
    })
    .toSorted((a, b) => b.player.averages.points - a.player.averages.points)
}

/** The athletes in the order of their MVP odds. The odds themselves stay out. */
function mvpFavourites({ items }: Futures): string[] {
  const books = items
    .find(({ name }) => name === MVP_BET)
    ?.futures.find(({ provider }) => provider.name === BOOKMAKER)?.books
  return (books ?? []).flatMap(
    ({ athlete }) => athlete?.$ref.match(/\/athletes\/(\d+)/)?.[1] ?? [],
  )
}

/**
 * The top scorers, and the MVP race among players with averages. Once betting
 * on the award has closed, there is no race.
 */
export function toPlayers(
  averages: Averages,
  futures: Futures,
  teams: readonly Team[],
): Pick<League, 'players' | 'minimumGames' | 'mvpRace'> {
  const rated = readAverages(averages, teams)
  const played = Math.max(...teams.map(({ wins, losses }) => wins + losses))
  const minimumGames = Math.floor(played / 2)

  const favourites = mvpFavourites(futures)
    .flatMap((id) => rated.find(({ espnId }) => espnId === id) ?? [])
    .slice(0, RACE_LENGTH)
  const race = favourites.length === RACE_LENGTH ? favourites : []
  const scorers = rated
    .filter(({ player }) => player.games >= minimumGames)
    .slice(0, TOP_SCORERS)

  return {
    players: [...new Set([...scorers, ...race])].map(({ player }) => player),
    minimumGames,
    mvpRace: {
      source: `${BOOKMAKER} odds, via ESPN`,
      names: race.map(({ player }) => player.name),
    },
  }
}
