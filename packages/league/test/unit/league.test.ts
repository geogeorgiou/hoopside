import { describe, expect, it } from 'vite-plus/test'

import {
  CONFERENCES,
  counted,
  findGame,
  findTeam,
  fold,
  fullDate,
  gameDates,
  gamesOn,
  headlineOf,
  lastName,
  latestDate,
  leagueSchema,
  linesIn,
  loadedDays,
  recordOf,
  savedLeague,
  shortDate,
  standings,
  storyOf,
  updatedOn,
  weekday,
  winnerOf,
} from '../../src'
import type { Game, League } from '../../src'

const league = savedLeague()

/** The saved league with its games moved to other days. */
function playedOn(...dates: string[]): League {
  return {
    ...league,
    games: dates.map((date, index) => ({ ...league.games[index], date })),
  }
}

function find(id: string): Game {
  const game = findGame(league, id)
  if (!game) throw new Error(`No game ${id}`)
  return game
}

describe('the saved league', () => {
  it('has teams seeded 1 to 15 in each conference', () => {
    for (const conference of CONFERENCES) {
      expect(standings(league, conference).map(({ seed }) => seed)).toEqual(
        Array.from({ length: 15 }, (_, index) => index + 1),
      )
    }
  })

  it('agrees with itself: records on the last day match the standings', () => {
    const wrong = gamesOn(league, latestDate(league))
      .flatMap(({ away, home }) => [away, home])
      .filter(({ teamId, record }) => {
        const team = findTeam(league, teamId)
        return !team || recordOf(team) !== record
      })
    expect(wrong).toEqual([])
  })

  it('knows the leaders of every game on the last day', () => {
    for (const game of gamesOn(league, latestDate(league))) {
      expect(linesIn(game), game.id).toHaveLength(2)
    }
  })

  it('has nobody below its own minimum of games', () => {
    expect(
      league.players.filter(({ games }) => games < league.minimumGames),
    ).toEqual([])
  })
})

describe('a league that doesn’t add up is refused', () => {
  const [game] = league.games
  it.each<[string, Partial<League>]>([
    ['a missing team', { teams: league.teams.slice(1) }],
    ['a team twice', { teams: [...league.teams.slice(1), league.teams[1]] }],
    ['a player twice', { players: [...league.players, league.players[0]] }],
    ['a game twice', { games: [game, game] }],
    ['no games', { games: [] }],
    [
      'a team nobody knows',
      { games: [{ ...game, away: { ...game.away, teamId: 'XYZ' } }] },
    ],
    [
      'an MVP candidate without averages',
      { mvpRace: { source: 'Someone', names: ['Nobody'] } },
    ],
  ])('%s', (_, part) => {
    expect(leagueSchema.safeParse({ ...league, ...part }).success).toBe(false)
  })
})

describe('games', () => {
  it('tells a hand-written story, or a plain one', () => {
    const told = find('2026-12-29-chi-atl')
    const plain = find('2026-12-28-nop-tor')
    expect(headlineOf(league, told)).toBe(
      'Hawks hold off Bulls by a single point',
    )
    expect(winnerOf(told).teamId).toBe('ATL')
    expect(headlineOf(league, plain)).toBe('Raptors beat Pelicans by 13')
    expect(storyOf(league, plain)).toContain('Raptors moved to 13-19.')
  })

  it('tells a plain story through the winner’s leader when it knows them', () => {
    const game = {
      ...find('2026-12-29-chi-atl'),
      headline: undefined,
      story: undefined,
    }
    expect(headlineOf(league, game)).toBe('Hawks beat Bulls by 1')
    expect(storyOf(league, game)).toBe(
      'Dyson Daniels had 18 points, 15 rebounds and 7 assists. The Hawks moved to 19-13.',
    )
  })

  it('covers three days in order', () => {
    expect(gameDates(league)).toEqual([
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
    ])
  })
})

describe('days in words', () => {
  it.each([
    ['from December 27 to 29', league],
    [
      'from December 30 to January 1',
      playedOn('2027-01-01', '2026-12-30', '2026-12-31'),
    ],
    ['on January 1', playedOn('2027-01-01')],
  ])('%s', (words, one) => {
    expect(loadedDays(one)).toBe(words)
  })

  it('dates an update by the league’s clock', () => {
    expect(updatedOn(league)).toBe('2026-12-30')
    expect(
      updatedOn({
        ...league,
        origin: {
          kind: 'live',
          source: 'ESPN',
          updatedAt: '2026-12-30T03:00:00.000Z',
        },
      }),
    ).toBe('2026-12-29')
  })
})

describe('formatting', () => {
  it('writes days the same in every time zone', () => {
    expect(weekday('2026-12-29')).toBe('Tuesday')
    expect(shortDate('2026-12-29')).toBe('Dec 29')
    expect(fullDate('2026-12-29')).toBe('Dec 29, 2026')
  })

  it('counts one thing and many', () => {
    expect(counted(1, 'rebound')).toBe('1 rebound')
    expect(counted(0, 'rebound')).toBe('0 rebounds')
  })

  it('shortens names', () => {
    expect(lastName('Darius Acuff Jr.')).toBe('Acuff')
    expect(lastName('Trey Murphy III')).toBe('Murphy')
    expect(lastName('Shai Gilgeous-Alexander')).toBe('Gilgeous-Alexander')
  })

  it('folds accents and possessives away', () => {
    expect(fold('Luka Dončić’s night?')).toBe('luka doncic night')
  })
})
