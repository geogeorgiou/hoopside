import { latestDate, weekday } from '@hoopside/league'
import type { League } from '@hoopside/league'
import { mvpRace, seasonLeaders, shortName, topGames } from '@hoopside/stats'

import {
  questionAbout,
  teamComparisonQuestion,
} from '@/features/agent/utils/questions'

interface QuestionGroup {
  title: string
  questions: string[]
}

/** Questions the agent can answer about this league, by subject. */
export function questionGroups(league: League): QuestionGroup[] {
  const date = latestDate(league)
  const day = weekday(date)
  const [topGame] = topGames(league, date)
  const [one, other] = [
    ...new Set([...mvpRace(league), ...seasonLeaders(league, 'points')]),
  ].map(({ name }) => shortName(league, name))
  return [
    {
      title: 'Awards and players',
      questions: [
        'Who leads the MVP race?',
        `Compare ${one} and ${other}`,
        'Who leads the league in assists?',
      ],
    },
    {
      title: `${day}’s games`,
      questions: [
        `Who had the best night on ${day}?`,
        questionAbout(league, topGame),
        `Who had the most rebounds on ${day}?`,
      ],
    },
    {
      title: 'Teams',
      questions: [
        'How are the Lakers doing?',
        teamComparisonQuestion(league),
        'Who leads the East?',
        'What was the biggest win?',
      ],
    },
  ]
}
