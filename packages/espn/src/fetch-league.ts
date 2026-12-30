import { leagueSchema, savedLeague } from '@hoopside/league'
import type { Game, League } from '@hoopside/league'
import type { z } from 'zod'

import { dayBefore, leagueDay, seasonMonths } from './day'
import { finishedGames, toGame, toPlayers, toTeams } from './map'
import {
  averagesSchema,
  boxScoreSchema,
  futuresSchema,
  scoreboardSchema,
  standingsSchema,
  teamAveragesSchema,
} from './schema'

const NBA = 'sports/basketball/nba'
const SITE = `https://site.api.espn.com/apis/site/v2/${NBA}`
const STANDINGS = `https://site.api.espn.com/apis/v2/${NBA}/standings`
const AVERAGES = `https://site.web.api.espn.com/apis/common/v3/${NBA}/statistics/byathlete`
const TEAM_AVERAGES = `https://site.web.api.espn.com/apis/common/v3/${NBA}/statistics/byteam`
const SEASONS =
  'https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba/seasons'

const REGULAR_SEASON = '2'

/** More games than any month has. */
const GAMES_A_MONTH = '500'
/** For the whole league, because a fan is waiting for the page. */
const TIMEOUT = 15_000

export type Request = (url: string, signal: AbortSignal) => Promise<Response>

const overTheNetwork: Request = (url, signal) => fetch(url, { signal })

/**
 * Reads the league from ESPN as it stood when the day began: every game of
 * the season so far, never the day under way. Rejects when anything is missing
 * or doesn't add up, because half a league is worse than an older one.
 */
export async function fetchLeague(
  now: Date,
  request: Request = overTheNetwork,
): Promise<League> {
  const signal = AbortSignal.timeout(TIMEOUT)
  const { teams } = savedLeague()

  /**
   * ESPN's cache answers the first request in a while with its old copy, and
   * only then gets a new one. At one request a day that would always be
   * yesterday's, so every load asks for addresses nobody has asked for before.
   */
  const read = async <Schema extends z.ZodTypeAny>(
    schema: Schema,
    address: string,
    query: Record<string, string>,
  ): Promise<z.output<Schema>> => {
    const fresh = { ...query, _: String(now.getTime()) }
    const url = `${address}?${new URLSearchParams(fresh).toString()}`
    const response = await request(url, signal)
    if (!response.ok) throw new Error(`ESPN said ${response.status} to ${url}`)
    const result = schema.safeParse(await response.json())
    if (!result.success) {
      throw new Error(`ESPN changed its answer to ${url}`, {
        cause: result.error,
      })
    }
    return result.data
  }

  /** ESPN refuses a range of dates, but answers for a whole month. */
  const lastDay = dayBefore(leagueDay(now))
  const months = await Promise.all(
    seasonMonths(lastDay).map((month) =>
      read(scoreboardSchema, `${SITE}/scoreboard`, {
        dates: month.replace('-', ''),
        limit: GAMES_A_MONTH,
      }),
    ),
  )
  const played = finishedGames(
    months.flatMap(({ events }) => events),
    teams,
  )
    .map((event) => ({ event, date: leagueDay(new Date(event.date)) }))
    .filter(({ date }) => date <= lastDay)
    .toSorted((a, b) => b.date.localeCompare(a.date))
  const [latest] = played
  if (!latest) throw new Error('No NBA games this season yet')

  const season = String(latest.event.season.year)
  const regularSeason = { season, seasontype: REGULAR_SEASON }
  const [standings, teamAverages, averages, futures, games] = await Promise.all(
    [
      read(standingsSchema, STANDINGS, regularSeason),
      read(teamAveragesSchema, TEAM_AVERAGES, {
        ...regularSeason,
        limit: '100',
      }),
      read(averagesSchema, AVERAGES, {
        ...regularSeason,
        isqualified: 'false',
        sort: 'offensive.avgPoints:desc',
        limit: '1000',
      }),
      read(futuresSchema, `${SEASONS}/${season}/futures`, { limit: '100' }),
      Promise.all(
        played.map(async ({ event, date }): Promise<Game> => {
          if (date !== latest.date) return toGame(event, date)
          const boxScore = await read(boxScoreSchema, `${SITE}/summary`, {
            event: event.id,
          })
          return toGame(event, date, boxScore)
        }),
      ),
    ],
  )

  const current = toTeams(teams, standings, teamAverages)
  return leagueSchema.parse({
    origin: {
      kind: 'live',
      source: 'ESPN',
      updatedAt: now.toISOString(),
    },
    teams: current,
    ...toPlayers(averages, futures, current),
    games,
  } satisfies League)
}
