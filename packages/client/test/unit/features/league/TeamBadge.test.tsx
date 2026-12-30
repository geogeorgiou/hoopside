import { existsSync } from 'node:fs'

import { savedLeague } from '@hoopside/league'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, test } from 'vite-plus/test'

import { TeamBadge } from '@/features/league/components/TeamBadge'
import { LeagueContext } from '@/features/league/hooks/use-league'

const league = savedLeague()

function wrapper({ children }: { children: ReactNode }) {
  return <LeagueContext value={league}>{children}</LeagueContext>
}

test.each(league.teams.map(({ id }) => id))('%s has a logo to show', (id) => {
  const { container } = render(<TeamBadge teamId={id} />, { wrapper })
  const src = container.querySelector('img')?.getAttribute('src')
  expect(src).toBe(`/teams/${id}.svg`)
  expect(existsSync(`public${src}`)).toBe(true)
})

test('a team the league does not know shows its code', () => {
  const { container } = render(<TeamBadge teamId="XYZ" />, { wrapper })
  expect(container.querySelector('img')).toBeNull()
  expect(container.textContent).toBe('XYZ')
})
