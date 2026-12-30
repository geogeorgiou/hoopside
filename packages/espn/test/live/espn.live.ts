import { gamesOn, latestDate, linesIn } from '@hoopside/league'
import { expect, it } from 'vite-plus/test'

import { fetchLeague } from '../../src'

it('ESPN still answers in the shape we read', async () => {
  const league = await fetchLeague(new Date())
  const latest = gamesOn(league, latestDate(league))
  expect(latest.flatMap(linesIn)).toHaveLength(latest.length * 2)
})
