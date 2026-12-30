import {
  CONFERENCES,
  getTeam,
  latestDate,
  shortDate,
  standings,
  weekday,
} from '@hoopside/league'
import type { Game, League } from '@hoopside/league'
import { gamesBetween } from '@hoopside/stats'

/** What to ask about one game. It names the day if the teams met again since. */
export function questionAbout(
  league: League,
  { id, date, away, home }: Game,
): string {
  const [last] = gamesBetween(league, away.teamId, home.teamId)
  const day = last.id === id ? '' : ` on ${shortDate(date)}`
  return `What happened in ${getTeam(league, away.teamId).name} vs ${getTeam(league, home.teamId).name}${day}?`
}

/** Sets the best team of one conference against the best of the other. */
export function teamComparisonQuestion(league: League): string {
  const [one, other] = CONFERENCES.map(
    (conference) => standings(league, conference)[0].name,
  )
  return `Compare the ${one} and the ${other}`
}

/** Questions offered wherever a fan can ask one. */
export function quickQuestions(league: League): string[] {
  return [
    'Who leads the MVP race?',
    `Who had the best night on ${weekday(latestDate(league))}?`,
    'Which games were closest?',
    teamComparisonQuestion(league),
  ]
}
