import {
  getTeam,
  latestDate,
  linesIn,
  marginOf,
  savedLeague,
} from '@hoopside/league'
import type { League } from '@hoopside/league'
import { describe, expect, it } from 'vite-plus/test'

import {
  LOWEST_SHARE,
  bestLines,
  bestRecords,
  biggestWins,
  closestGames,
  comparePlayers,
  compareTeams,
  dayLeaders,
  dateIn,
  gamesBetween,
  gamesOf,
  lineOn,
  lineTotal,
  mvpRace,
  playersIn,
  rangeShare,
  seasonLeaders,
  shares,
  shortName,
  teamsIn,
  topGames,
  winsIn,
} from '../../src'

const league = savedLeague()
const LATEST = latestDate(league)

function player(name: string) {
  const found = league.players.find((one) => one.name === name)
  if (!found) throw new Error(`No player ${name}`)
  return found
}

describe('rankings', () => {
  it('ranks the season by any stat', () => {
    expect(seasonLeaders(league, 'points')[0].name).toBe('Luka Dončić')
    expect(seasonLeaders(league, 'assists')[0].name).toBe('Nikola Jokić')
    expect(seasonLeaders(league, 'blocks', 1)).toHaveLength(1)
  })

  it('ranks one day by its game leaders', () => {
    expect(dayLeaders(league, LATEST, 'rebounds')[0].rebounds).toBe(15)
    expect(dayLeaders(league, '2026-12-27', 'points')).toEqual([])
  })

  it('finds the best all-round line', () => {
    const [best] = bestLines(league, LATEST)
    expect(best.name).toBe('Cooper Flagg')
    expect(lineTotal(best)).toBe(60)
  })

  it('orders records across the league or by seed', () => {
    expect(bestRecords(league)[0].name).toBe('Spurs')
    expect(bestRecords(league, 'East')[0].name).toBe('Celtics')
  })

  it('finds the tightest and the most one-sided games', () => {
    expect(closestGames(league.games).map(marginOf)).toEqual([1, 1, 2, 2])
    expect(marginOf(biggestWins(league.games)[0])).toBe(43)
  })

  it('leaves out players with too few games', () => {
    const strict: League = { ...league, minimumGames: 27 }
    expect(seasonLeaders(strict, 'points')[0].name).toBe('Victor Wembanyama')
  })

  it('puts the games picked by hand first', () => {
    expect(topGames(league, LATEST).map(({ home }) => home.teamId)).toEqual([
      'ATL',
      'DAL',
      'LAL',
      'OKC',
    ])
  })

  it('ranks the rest by margin, then by the biggest line', () => {
    const plain: League = {
      ...league,
      games: league.games.map((game) => ({ ...game, featured: undefined })),
    }
    const top = topGames(plain, LATEST, 20)
    const margins = top.map(marginOf)
    expect(margins).toEqual(margins.toSorted((a, b) => a - b))
    for (const [index, game] of top.slice(1).entries()) {
      if (marginOf(top[index]) !== marginOf(game)) continue
      const [before, after] = [top[index], game].map((one) =>
        Math.max(...linesIn(one).map(lineTotal)),
      )
      expect(before).toBeGreaterThanOrEqual(after)
    }
  })

  it('keeps the MVP race in order', () => {
    expect(mvpRace(league).map(({ name }) => name)).toEqual([
      'Victor Wembanyama',
      'Luka Dončić',
      'Cooper Flagg',
    ])
  })
})

describe('comparePlayers', () => {
  it('counts who leads in what', () => {
    const { leftLeads, rightLeads, stats } = comparePlayers(
      player('Cooper Flagg'),
      player('Luka Dončić'),
    )
    expect(stats).toHaveLength(6)
    expect([leftLeads, rightLeads]).toEqual([4, 2])
  })

  it('gives a tie to neither', () => {
    const { leftLeads, rightLeads } = comparePlayers(
      player('Cooper Flagg'),
      player('Cooper Flagg'),
    )
    expect([leftLeads, rightLeads]).toEqual([0, 0])
  })
})

describe('compareTeams', () => {
  const [lakers, celtics] = ['LAL', 'BOS'].map((id) => getTeam(league, id))

  it('counts who leads in what, by season averages', () => {
    const { leftLeads, rightLeads, stats } = compareTeams(
      league,
      lakers,
      celtics,
    )
    expect(stats.map(({ stat }) => stat)).toEqual([
      'points',
      'rebounds',
      'assists',
      'fieldGoals',
      'blocks',
    ])
    expect([leftLeads, rightLeads]).toEqual([3, 2])
  })

  it('gives a tie to neither', () => {
    const { leftLeads, rightLeads } = compareTeams(league, lakers, lakers)
    expect([leftLeads, rightLeads]).toEqual([0, 0])
  })

  it('leaves teams that have not played out of the league’s range', () => {
    const none = {
      points: 0,
      rebounds: 0,
      assists: 0,
      fieldGoals: 0,
      blocks: 0,
    }
    const idle = { ...celtics, id: 'NEW', wins: 0, losses: 0, averages: none }
    const early = { ...league, teams: [...league.teams, idle] }
    expect(compareTeams(early, lakers, celtics)).toEqual(
      compareTeams(league, lakers, celtics),
    )
  })
})

describe('teams', () => {
  it('finds a team’s games and wins', () => {
    const games = gamesOf(league, 'LAL')
    expect(games).toHaveLength(2)
    expect(winsIn(games, 'LAL')).toBe(2)
  })

  it('finds a game whoever is named first', () => {
    const games = gamesBetween(league, 'CHI', 'ATL')
    expect(games).toHaveLength(1)
    expect(games).toEqual(gamesBetween(league, 'ATL', 'CHI'))
    expect(gamesBetween(league, 'CHI', 'LAL')).toEqual([])
  })

  it('lists games newest first, and so breaks ties between margins', () => {
    const [game] = gamesBetween(league, 'CHI', 'ATL')
    const older = { ...game, id: 'older', date: '2026-11-02' }
    const twice: League = { ...league, games: [older, game] }
    const ids = [game.id, 'older']
    expect(gamesBetween(twice, 'CHI', 'ATL').map(({ id }) => id)).toEqual(ids)
    expect(closestGames(twice.games).map(({ id }) => id)).toEqual(ids)
  })

  it('finds a player’s line on a day', () => {
    expect(lineOn(league, LATEST, 'Cooper Flagg')?.points).toBe(39)
    expect(lineOn(league, LATEST, 'Stephen Curry')).toBeUndefined()
  })
})

describe('names in a question', () => {
  it.each([
    ['Compare Flagg and Dončić', ['Cooper Flagg', 'Luka Dončić']],
    ['doncic vs flagg', ['Luka Dončić', 'Cooper Flagg']],
    ['How good is SGA?', ['Shai Gilgeous-Alexander']],
    ['How is LeBron doing?', ['LeBron James']],
    ['Who won?', []],
  ])('%s', (question, names) => {
    expect(playersIn(league, question)).toEqual(names)
  })

  it('tells players with the same last name apart by their full name', () => {
    const [anyone, ...others] = league.players
    const twins: League = {
      ...league,
      players: [
        { ...anyone, name: 'Jalen Williams' },
        { ...anyone, name: 'Jaylin Williams' },
        ...others,
      ],
    }
    expect(playersIn(twins, 'How is Jaylin Williams?')).toEqual([
      'Jaylin Williams',
    ])
    expect(playersIn(twins, 'How is Williams?')).toHaveLength(2)
    expect(shortName(twins, 'Jaylin Williams')).toBe('Jaylin Williams')
    expect(shortName(league, 'Luka Dončić')).toBe('Dončić')
  })

  it('finds teams by nickname and singular', () => {
    const ids = teamsIn(league, 'Did the Sixers beat a King?').map(
      ({ id }) => id,
    )
    expect(ids).toEqual(['PHI', 'SAC'])
  })
})

it('finds a day with games in a question', () => {
  expect(dateIn(league, 'Bulls vs Hawks on Dec 29?')).toBe('2026-12-29')
  expect(dateIn(league, 'Bulls vs Hawks on Dec 2?')).toBeUndefined()
})

it('measures bars against the largest value', () => {
  expect(shares([10, 5, 0])).toEqual([100, 50, 0])
  expect(shares([0, 0])).toEqual([0, 0])
})

it('places a value between the lowest and the highest', () => {
  const share = rangeShare([110, 100, 120])
  expect([100, 110, 120].map(share)).toEqual([LOWEST_SHARE, 60, 100])
  expect(rangeShare([5, 5])(5)).toBe(100)
})
