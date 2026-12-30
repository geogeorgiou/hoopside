import { CONFERENCES, savedLeague, standings } from '@hoopside/league'
import type { League } from '@hoopside/league'
import { expect, it } from 'vite-plus/test'

import { questionAbout, quickQuestions } from '@/features/agent/utils/questions'
import { questionGroups } from '@/features/chat/utils/question-groups'

const saved = savedLeague()
const all = (league: League) =>
  questionGroups(league).flatMap(({ title, questions }) => [
    title,
    ...questions,
  ])

it('asks about the players, the day and the games that are loaded', () => {
  expect(all(saved)).toEqual(
    expect.arrayContaining([
      'Compare Wembanyama and Dončić',
      'Tuesday’s games',
      'What happened in Bulls vs Hawks?',
    ]),
  )
})

it('offers a team comparison everywhere, as an easy one to start with', () => {
  const [east, west] = CONFERENCES.map(
    (conference) => standings(saved, conference)[0].name,
  )
  const question = `Compare the ${east} and the ${west}`
  expect(quickQuestions(saved)).toContain(question)
  expect(all(saved)).toContain(question)
})

it('compares scorers while there is no MVP race', () => {
  const league = { ...saved, mvpRace: { source: 'Nobody', names: [] } }
  expect(all(league)).toContain('Compare Dončić and Wembanyama')
})

it('names the day of a game only when the teams met again since', () => {
  const [game] = saved.games
  const older = { ...game, id: 'older', date: '2026-11-02' }
  const league = { ...saved, games: [...saved.games, older] }
  expect(questionAbout(league, game)).toBe('What happened in Bulls vs Hawks?')
  expect(questionAbout(league, older)).toBe(
    'What happened in Bulls vs Hawks on Nov 2?',
  )
})
