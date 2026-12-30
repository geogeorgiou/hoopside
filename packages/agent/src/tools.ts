import { FunctionTool } from '@google/adk'
import type { Context } from '@google/adk'
import {
  CONFERENCES,
  LINE_STATS,
  STATS,
  TEAM_STATS,
  fullDate,
  gamesOn,
  latestDate,
  loadedDays,
  shortDate,
} from '@hoopside/league'
import type { Game, League, Player, Team } from '@hoopside/league'
import {
  bestLines,
  bestRecords,
  biggestWins,
  closestGames,
  comparePlayers,
  compareTeams,
  dayLeaders,
  gamesBetween,
  hasPlayed,
  lineOn,
  mvpRace,
  playersIn,
  teamsIn,
} from '@hoopside/stats'
import { A2UI_OPERATIONS_KEY } from '@hoopside/surfaces'
import { z } from 'zod4'

import * as surfaces from './surfaces'
import type { Answer } from './surfaces'

/**
 * The agent's tools.
 *
 * A tool returns a `summary` for the model to talk about and `a2ui_operations`
 * for the fan to look at. AG-UI carries the result to the CopilotKit runtime,
 * whose A2UI middleware turns the operations into a surface.
 */
export type ToolResult =
  | { summary: string; [A2UI_OPERATIONS_KEY]: Answer['operations'] }
  | { error: string }

/** Unique per call, so a new surface never overwrites an earlier one. */
function surfaceId(kind: string, context?: Context): string {
  return `${kind}-${context?.functionCallId ?? crypto.randomUUID()}`
}

function shown({ headline, operations }: Answer, detail: string): ToolResult {
  return {
    summary: `On screen: ${headline}. ${detail}`,
    [A2UI_OPERATIONS_KEY]: operations,
  }
}

function describeAverages({ name, averages }: Player): string {
  const stats = STATS.map((stat) => `${stat} ${averages[stat]}`).join(', ')
  return `${name}: ${stats}.`
}

function describeTeamAverages({ name, averages }: Team): string {
  const stats = TEAM_STATS.map((stat) => `${stat} ${averages[stat]}`)
  return `${name}: ${stats.join(', ')}.`
}

function averagesOf({ players }: League, name: string): Player | undefined {
  return players.find((player) => player.name === name)
}

function listed(games: readonly Game[]): string {
  return new Intl.ListFormat('en-US').format(
    games.map(({ date }) => fullDate(date)),
  )
}

const NO_LINES = 'There are no game leaders for the latest day.'

const playerName = z
  .string()
  .describe('A player’s name, such as "Cooper Flagg" or "Flagg".')
const gameDay = z
  .string()
  .optional()
  .describe('One day, as YYYY-MM-DD. Only when the fan names a day.')
const teamName = z.string().describe('A team’s name, such as "Lakers".')

/** The tools for one league, so every answer in a run agrees with the next. */
export function createTools(league: League) {
  const day = latestDate(league)

  const showMvpRace = new FunctionTool({
    name: 'show_mvp_race',
    description: 'Shows the MVP ranking with season averages and team records.',
    parameters: z.object({}),
    execute: (_, context): ToolResult => {
      const players = mvpRace(league)
      if (players.length === 0)
        return { error: 'There is no MVP ranking to show right now.' }
      return shown(
        surfaces.raceSurface(league, surfaceId('race', context), players),
        players.map(describeAverages).join(' '),
      )
    },
  })

  const showComparison = new FunctionTool({
    name: 'compare_players',
    description: 'Compares the season averages of two players side by side.',
    parameters: z.object({ first: playerName, second: playerName }),
    execute: ({ first, second }, context): ToolResult => {
      const found = [first, second].map((name) => playersIn(league, name).at(0))
      const [left, right] = found.map(
        (name) => name && averagesOf(league, name),
      )
      if (!left || !right) {
        return {
          error: `No season averages for ${left ? second : first}. They are loaded for top scorers only. Use show_player for someone who played on the last day.`,
        }
      }
      if (left === right) return { error: 'That is the same player twice.' }
      return shown(
        surfaces.comparisonSurface(
          league,
          surfaceId('compare', context),
          comparePlayers(left, right),
        ),
        `${describeAverages(left)} ${describeAverages(right)}`,
      )
    },
  })

  const showPlayer = new FunctionTool({
    name: 'show_player',
    description:
      'Shows how one player is doing: season averages next to their latest game.',
    parameters: z.object({ player: playerName }),
    execute: ({ player }, context): ToolResult => {
      const name = playersIn(league, player).at(0)
      if (!name) return { error: `Nothing is loaded for ${player}.` }
      const season = averagesOf(league, name)
      return shown(
        surfaces.playerSurface(
          league,
          surfaceId('player', context),
          name,
          season,
          lineOn(league, day, name),
        ),
        season ? describeAverages(season) : '',
      )
    },
  })

  const showSeasonLeaders = new FunctionTool({
    name: 'show_season_leaders',
    description:
      'Shows who leads the league over the season, as bar charts with a tab for every stat.',
    parameters: z.object({
      stat: z.enum(STATS).describe('The stat to open on.'),
    }),
    execute: ({ stat }, context) =>
      shown(
        surfaces.seasonLeadersSurface(
          league,
          surfaceId('leaders', context),
          stat,
        ),
        'The fan can switch between all six stats.',
      ),
  })

  const showDayLeaders = new FunctionTool({
    name: 'show_day_leaders',
    description:
      'Shows who had the most of one stat on the latest day of games.',
    parameters: z.object({ stat: z.enum(LINE_STATS) }),
    execute: ({ stat }, context): ToolResult => {
      const lines = dayLeaders(league, day, stat)
      if (lines.length === 0) return { error: NO_LINES }
      return shown(
        surfaces.dayLeadersSurface(
          league,
          surfaceId('day', context),
          stat,
          lines,
        ),
        'Counts only each team’s listed game leader.',
      )
    },
  })

  const showBestNights = new FunctionTool({
    name: 'show_best_nights',
    description:
      'Shows the best all-round performances on the latest day of games.',
    parameters: z.object({}),
    execute: (_, context): ToolResult => {
      const lines = bestLines(league, day)
      if (lines.length === 0) return { error: NO_LINES }
      return shown(
        surfaces.bestLinesSurface(league, surfaceId('best', context), lines),
        'Ranked by points, rebounds and assists added together.',
      )
    },
  })

  const showStandings = new FunctionTool({
    name: 'show_standings',
    description: 'Shows the best records in the league or in one conference.',
    parameters: z.object({
      conference: z
        .enum(CONFERENCES)
        .optional()
        .describe('Leave out for the whole league.'),
    }),
    execute: ({ conference }, context) => {
      const teams = bestRecords(league, conference)
      return shown(
        surfaces.standingsSurface(
          league,
          surfaceId('standings', context),
          teams,
          conference,
        ),
        teams
          .map(({ name, wins, losses }) => `${name} ${wins}-${losses}`)
          .join(', '),
      )
    },
  })

  const showMargins = new FunctionTool({
    name: 'show_games_by_margin',
    description:
      'Shows the closest games or the biggest wins, of the season or of one day, as score cards.',
    parameters: z.object({
      order: z.enum(['closest', 'biggest']),
      date: gameDay,
    }),
    execute: ({ order, date }, context): ToolResult => {
      const pool = date ? gamesOn(league, date) : league.games
      if (pool.length === 0) {
        return { error: `There are no games loaded for ${date}.` }
      }
      const days = date ? `on ${shortDate(date)}` : loadedDays(league)
      return shown(
        surfaces.marginsSurface(
          league,
          surfaceId('margins', context),
          order,
          order === 'closest' ? closestGames(pool) : biggestWins(pool),
          pool,
          days,
        ),
        `Covers the games played ${days}.`,
      )
    },
  })

  const showTeam = new FunctionTool({
    name: 'show_team',
    description: 'Shows a team’s place in the standings and its latest games.',
    parameters: z.object({ team: teamName }),
    execute: ({ team }, context): ToolResult => {
      const found = teamsIn(league, team).at(0)
      if (!found) return { error: `No team called ${team}.` }
      return shown(
        surfaces.teamSurface(league, surfaceId('team', context), found),
        `${found.gamesBehind} games behind first place.`,
      )
    },
  })

  const showTeamComparison = new FunctionTool({
    name: 'compare_teams',
    description:
      'Compares two teams over the whole season: points, rebounds, assists, field goal % and blocks, drawn as a polygon. For one game between them, use show_game.',
    parameters: z.object({ first: teamName, second: teamName }),
    execute: ({ first, second }, context): ToolResult => {
      const [left, right] = [first, second].map((name) =>
        teamsIn(league, name).at(0),
      )
      if (!left || !right) {
        return { error: `No team called ${left ? second : first}.` }
      }
      if (left === right) return { error: 'That is the same team twice.' }
      const idle = [left, right].find((team) => !hasPlayed(team))
      if (idle) {
        return { error: `The ${idle.name} have not played this season yet.` }
      }
      return shown(
        surfaces.teamComparisonSurface(
          league,
          surfaceId('teams', context),
          compareTeams(league, left, right),
        ),
        `${describeTeamAverages(left)} ${describeTeamAverages(right)}`,
      )
    },
  })

  const showGame = new FunctionTool({
    name: 'show_game',
    description:
      'Shows what happened when two teams met: the last time, or on one day. To compare their seasons, use compare_teams.',
    parameters: z.object({
      first: teamName,
      second: teamName,
      date: gameDay,
    }),
    execute: ({ first, second, date }, context): ToolResult => {
      const [one, other] = [first, second].map((name) =>
        teamsIn(league, name).at(0),
      )
      if (!one || !other) {
        return { error: `No team called ${one ? second : first}.` }
      }
      const meetings = gamesBetween(league, one.id, other.id)
      if (meetings.length === 0) {
        return {
          error: `The ${one.name} and the ${other.name} did not play each other ${loadedDays(league)}.`,
        }
      }
      const game = date
        ? meetings.find((meeting) => meeting.date === date)
        : meetings[0]
      if (!game) {
        return {
          error: `The ${one.name} and the ${other.name} did not play each other that day. They met on ${listed(meetings)}.`,
        }
      }
      const others = meetings.filter((meeting) => meeting !== game)
      return shown(
        surfaces.gameSurface(league, surfaceId('game', context), game),
        others.length > 0 ? `They also met on ${listed(others)}.` : '',
      )
    },
  })

  return [
    showMvpRace,
    showComparison,
    showPlayer,
    showSeasonLeaders,
    showDayLeaders,
    showBestNights,
    showStandings,
    showMargins,
    showTeam,
    showTeamComparison,
    showGame,
  ]
}
