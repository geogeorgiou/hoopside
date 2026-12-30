import games from './data/games.json' with { type: 'json' }
import mvpRace from './data/mvp-race.json' with { type: 'json' }
import origin from './data/origin.json' with { type: 'json' }
import players from './data/players.json' with { type: 'json' }
import teams from './data/teams.json' with { type: 'json' }
import { leagueSchema } from './schema'
import type { League } from './schema'

/** The fewest games behind an average in `players.json`. */
const MINIMUM_GAMES = 15

let league: League | undefined

/**
 * The saved copy: what tests run on, and what fans see when no live league has
 * ever loaded. Its teams also lend their names and colours to the live one.
 */
export function savedLeague(): League {
  league ??= leagueSchema.parse({
    origin,
    teams,
    players,
    minimumGames: MINIMUM_GAMES,
    games,
    mvpRace,
  })
  return league
}
