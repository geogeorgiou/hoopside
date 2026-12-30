import { savedLeague } from '@hoopside/league'
import type { League } from '@hoopside/league'
import { render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vite-plus/test'

import { LastUpdate } from '@/features/league/components/LastUpdate'
import { LeagueContext } from '@/features/league/hooks/use-league'

const saved = savedLeague()
const updatedAt = '2026-12-30T10:05:00.000Z'
const live: League = {
  ...saved,
  origin: { kind: 'live', source: 'ESPN', updatedAt },
}

const inside = (league: League) => (
  <LeagueContext value={league}>
    <LastUpdate />
  </LeagueContext>
)

it('gives the saved copy its date', () => {
  const { container } = render(inside(saved))
  expect(container.textContent).toBe('Saved copy from Dec 30, 2026')
})

it('leaves the server in UTC, and turns to the fan’s time zone', () => {
  expect(renderToString(inside(live))).toMatch(/Dec 30, 10:05.AM UTC/)
  const { container } = render(inside(live))
  const local = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(updatedAt))
  expect(container.textContent).toBe(`Last update ${local}`)
})
