import { savedLeague } from '@hoopside/league'
import { expect, it } from 'vite-plus/test'

import { scoresSearchSchema } from '@/features/scores/constants'
import { selectGame } from '@/features/scores/utils/selection'

const league = savedLeague()

it.each([
  ['nothing', {}, '2026-12-29', '2026-12-29-chi-atl'],
  ['a day', { date: '2026-12-28' }, '2026-12-28', '2026-12-28-gsw-phx'],
  [
    'a game alone',
    { game: '2026-12-27-hou' },
    '2026-12-29',
    '2026-12-29-chi-atl',
  ],
  [
    'a game',
    { game: '2026-12-28-phi-gsw' },
    '2026-12-29',
    '2026-12-29-chi-atl',
  ],
  [
    'a game from another day than the one in the URL',
    { date: '2026-12-28', game: '2026-12-29-mia-dal' },
    '2026-12-28',
    '2026-12-28-gsw-phx',
  ],
  [
    'a real game',
    { game: '2026-12-28-cle-bos' },
    '2026-12-28',
    '2026-12-28-cle-bos',
  ],
])('%s', (_, search, date, id) => {
  const selected = selectGame(league, search)
  expect([selected.date, selected.game.id]).toEqual([date, id])
})

it.each([
  ['a real game', { game: '2026-12-28-cle-bos' }, false],
  ['nothing', {}, false],
  ['a day that is no longer loaded', { date: '2026-11-02' }, true],
  ['a game that is no longer loaded', { game: '2026-11-02-cle-bos' }, true],
  [
    'an old game on a day that is loaded',
    { date: '2026-12-28', game: '2026-11-02-cle-bos' },
    true,
  ],
])('says whether the URL led somewhere: %s', (_, search, missing) => {
  expect(selectGame(league, search).missing).toBe(missing)
})

it('shows the latest day for one that is no longer loaded', () => {
  expect(selectGame(league, { date: '2026-11-02' })).toMatchObject({
    date: '2026-12-29',
    game: { id: '2026-12-29-chi-atl' },
  })
})

it('drops what cannot be a day from the URL', () => {
  expect(scoresSearchSchema.parse({ date: 'yesterday' }).date).toBeUndefined()
  expect(scoresSearchSchema.parse({ date: '2026-11-02' }).date).toBe(
    '2026-11-02',
  )
})
