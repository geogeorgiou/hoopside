import {
  findTeam,
  gameDates,
  gamesOn,
  latestDate,
  linesIn,
  savedLeague,
  storyOf,
} from '@hoopside/league'
import type { Game } from '@hoopside/league'
import { describe, expect, it } from 'vite-plus/test'

import { fetchLeague } from '../../src'
import { seasonMonths } from '../../src/day'
import { finishedGames } from '../../src/map'
import {
  scoreboardSchema,
  standingsSchema,
  teamAveragesSchema,
} from '../../src/schema'
import { RECORDED_AT, playback, recorded } from '../fixtures'
import type { Json } from '../fixtures'

const saved = savedLeague()
const live = await fetchLeague(RECORDED_AT, playback().request)

const facts = ({ away, home }: Game) =>
  [away, home].map(({ teamId, score, record }) => ({ teamId, score, record }))

const plain = (text: string) =>
  text.normalize('NFD').replaceAll(/[\u0300-\u036F]/g, '')

function finishedOn(date: string) {
  const { events } = scoreboardSchema.parse(recorded(`scoreboard-${date}`))
  return finishedGames(events, saved.teams)
}

describe('ESPN agrees with the copy saved by hand from NBA.com', () => {
  it('on every game of the days in both', () => {
    const days = gameDates(saved)
    const games = days.flatMap((day) => gamesOn(live, day))
    expect(games).toHaveLength(saved.games.length)
    const byTeams = new Map(
      saved.games.map((game) => [
        `${game.date} ${game.away.teamId} ${game.home.teamId}`,
        game,
      ]),
    )
    for (const game of games) {
      const same = byTeams.get(
        `${game.date} ${game.away.teamId} ${game.home.teamId}`,
      )
      expect(same && facts(same), game.id).toEqual(facts(game))
    }
  })

  it('on the averages of everyone in both', () => {
    let compared = 0
    for (const player of live.players) {
      const same = saved.players.find(
        ({ name }) => plain(name) === plain(player.name),
      )
      if (!same) continue
      compared += 1
      expect({ ...player, name: '' }).toEqual({ ...same, name: '' })
    }
    expect(compared).toBeGreaterThan(20)
  })

  it('on the standings', () => {
    for (const team of saved.teams) {
      expect(findTeam(live, team.id)).toEqual(team)
    }
  })
})

describe('the league', () => {
  it('says where it came from and when', () => {
    expect(live.origin).toEqual({
      kind: 'live',
      source: 'ESPN',
      updatedAt: '2026-12-30T15:00:00.000Z',
    })
  })

  it('has full lines for both leaders, on the latest day only', () => {
    const latest = gamesOn(live, '2026-12-29')
    expect(latest.flatMap(linesIn)).toHaveLength(latest.length * 2)
    expect(gamesOn(live, '2026-12-28').flatMap(linesIn)).toEqual([])
    const hawks = latest.find(({ home }) => home.teamId === 'ATL')
    expect(hawks?.id).toBe('2026-12-29-chi-atl')
    expect(hawks?.home.leader).toEqual({
      name: 'Dyson Daniels',
      jersey: '5',
      points: 18,
      rebounds: 15,
      assists: 7,
    })
  })

  it('ranks the MVP race by the odds, without the odds', () => {
    expect(live.mvpRace).toEqual({
      source: 'DraftKings odds, via ESPN',
      names: ['Victor Wembanyama', 'Luka Doncic', 'Cooper Flagg'],
    })
    expect(JSON.stringify(live)).not.toMatch(/[+-]\d{3}/)
  })

  it('takes top scorers with enough games, however ESPN sorts them', () => {
    const names = live.players.map(({ name }) => name)
    const points = live.players.map(({ averages }) => averages.points)
    expect(live.minimumGames).toBe(17)
    expect(names).toContain('Stephen Curry')
    expect(names).not.toContain('Anthony Edwards')
    expect(points).toEqual(points.toSorted((a, b) => b - a))
  })

  it('keeps the NBA Cup final, which has no records', () => {
    const [final] = gamesOn(live, '2026-12-11')
    expect(facts(final)).toEqual([
      { teamId: 'SAS', score: 84, record: undefined },
      { teamId: 'BOS', score: 94, record: undefined },
    ])
    expect(storyOf(live, final)).toBe('Celtics 94, Spurs 84.')
  })

  it('has no headlines from ESPN', () => {
    for (const { headline, story } of live.games) {
      expect([headline, story]).toEqual([undefined, undefined])
    }
  })
})

describe('team averages', () => {
  it('are a team’s own, not its opponents’', () => {
    const { categories, teams } = teamAveragesSchema.parse(
      recorded('team-averages'),
    )
    const at = categories
      .find(({ name }) => name === 'offensive')
      ?.names.indexOf('avgPoints')
    const celtics = teams.find(({ team }) => team.abbreviation === 'BOS')
    const points = celtics?.categories
      .filter(({ name }) => name === 'offensive')
      .map(({ splitId, values }) => [splitId, values[at ?? -1]?.toFixed(1)])
    const own = findTeam(live, 'BOS')?.averages.points.toFixed(1)
    expect(points).toContainEqual(['0', own])
    expect(points).not.toContainEqual(['900', own])
  })

  it('are zero for a team that has not played yet', async () => {
    const standings = standingsSchema.parse(recorded('standings'))
    for (const { team, stats } of standings.children.flatMap(
      (conference) => conference.standings.entries,
    )) {
      if (team.abbreviation !== 'BOS') continue
      for (const stat of stats) {
        if (stat.name === 'wins' || stat.name === 'losses') stat.value = 0
      }
    }
    const averages = teamAveragesSchema.parse(recorded('team-averages'))
    const { request } = playback({
      standings,
      'team-averages': {
        ...averages,
        teams: averages.teams.filter(({ team }) => team.abbreviation !== 'BOS'),
      },
    })
    const league = await fetchLeague(RECORDED_AT, request)
    expect(findTeam(league, 'BOS')?.averages.points).toBe(0)
  })
})

describe('the MVP race', () => {
  const futures = recorded('futures') as {
    items: {
      name: string
      futures: { books: { athlete?: { $ref: string } }[] }[]
    }[]
  }
  const bet = futures.items.find(({ name }) => name.endsWith('MVP'))
  const books = bet?.futures[0].books ?? []

  it('keeps a candidate who is not a top scorer', async () => {
    const averages = recorded('averages') as {
      athletes: { athlete: { id: string; displayName: string } }[]
    }
    const knecht = averages.athletes.find(({ athlete }) =>
      athlete.displayName.endsWith('Knecht'),
    )
    const outsider = {
      athlete: { $ref: `http://espn/athletes/${knecht?.athlete.id}?lang=en` },
    }
    const { request } = playback({
      futures: {
        items: [
          {
            name: 'NBA - Regular Season MVP',
            futures: [
              {
                provider: { name: 'DraftKings' },
                books: [outsider, ...books],
              },
            ],
          },
        ],
      },
    })
    const league = await fetchLeague(RECORDED_AT, request)
    expect(league.mvpRace.names[0]).toBe('Dalton Knecht')
    expect(league.players.at(-1)?.name).toBe('Dalton Knecht')
  })

  it('is empty once the betting has closed', async () => {
    const { request } = playback({ futures: { items: [] } })
    const league = await fetchLeague(RECORDED_AT, request)
    expect(league.mvpRace.names).toEqual([])
  })
})

describe('which games count', () => {
  it.each([
    ['no preseason', '20261005', 0],
    ['no All-Star games', '20260215', 0],
    ['no postponed games', '20260125', 6],
  ])('%s', (_, date, count) => {
    expect(finishedOn(date)).toHaveLength(count)
  })
})

it('reads past a preseason guest without a team code', () => {
  const guest = recorded('scoreboard-20261005') as {
    events: { competitions: { competitors: { team: Json }[] }[] }[]
  }
  delete guest.events[0].competitions[0].competitors[0].team.abbreviation
  const { events } = scoreboardSchema.parse(guest)
  expect(finishedGames(events, saved.teams)).toEqual([])
})

describe('days', () => {
  it('asks for every month of the season so far', async () => {
    const { request, urls } = playback()
    await fetchLeague(RECORDED_AT, request)
    const dates = urls
      .filter((url) => url.includes('/scoreboard?'))
      .map((url) => new URL(url).searchParams.get('dates'))
    expect(dates).toEqual(['202610', '202611', '202612'])
  })

  it.each([
    ['2026-10-20', ['2026-10']],
    ['2027-02-01', ['2026-10', '2026-11', '2026-12', '2027-01', '2027-02']],
  ])('counts a season’s months from October to %s', (day, months) => {
    expect(seasonMonths(day)).toEqual(months)
  })

  it('leaves out the day under way', async () => {
    const { events } = scoreboardSchema.parse(recorded('scoreboard-20261228'))
    const empty = { boxscore: { players: [] } }
    const { request } = playback(
      Object.fromEntries(events.map(({ id }) => [`summary-${id}`, empty])),
    )
    const league = await fetchLeague(new Date('2026-12-29T15:00:00Z'), request)
    expect(latestDate(league)).toBe('2026-12-28')
  })

  it('asks past ESPN’s cache, with a new address for every load', async () => {
    const { request, urls } = playback()
    await fetchLeague(RECORDED_AT, request)
    await fetchLeague(new Date('2026-12-30T15:05:00Z'), request)
    expect(new Set(urls).size).toBe(urls.length)
  })

  it('looks past a month without games', async () => {
    const { request } = playback()
    const league = await fetchLeague(new Date('2027-01-03T15:00:00Z'), request)
    expect(gameDates(league)).toEqual(gameDates(live))
  })

  it('gives up before the first game of a season', async () => {
    const { request } = playback()
    await expect(
      fetchLeague(new Date('2026-10-10T15:00:00Z'), request),
    ).rejects.toThrow('No NBA games')
  })
})

describe('all or nothing', () => {
  it.each<[string, Parameters<typeof playback>[0], string]>([
    ['a refused request', { standings: 503 }, 'ESPN said 503'],
    ['a box score that is missing', { 'summary-401910211': 404 }, '404'],
    ['another shape', { averages: { rows: [] } }, 'ESPN changed its answer'],
    ['a missing team', { standings: { children: [] } }, 'no playoffSeed'],
    [
      'a team without averages',
      { 'team-averages': { categories: [], teams: [] } },
      'no averages for ATL',
    ],
  ])('%s refuses the whole league', async (_, changes, message) => {
    await expect(
      fetchLeague(RECORDED_AT, playback(changes).request),
    ).rejects.toThrow(message)
  })
})
