import { findGame, gameDates, latestDate } from '@hoopside/league'
import type { Game, League } from '@hoopside/league'
import { topGames } from '@hoopside/stats'

interface Selection {
  date: string
  /** The game in the big panel. */
  game: Game
  /** The URL names a day or a game that isn't loaded, such as a day off. */
  missing: boolean
}

/** What a URL points at: a game and its day, or the latest day's top game. */
export function selectGame(
  league: League,
  search: { date?: string; game?: string },
): Selection {
  const picked = search.game ? findGame(league, search.game) : undefined
  if (picked && (!search.date || search.date === picked.date)) {
    return { date: picked.date, game: picked, missing: false }
  }
  const knowsDay = !search.date || gameDates(league).includes(search.date)
  const date = (knowsDay && search.date) || latestDate(league)
  return {
    date,
    game: topGames(league, date)[0],
    missing: !knowsDay || Boolean(search.game && !picked),
  }
}
