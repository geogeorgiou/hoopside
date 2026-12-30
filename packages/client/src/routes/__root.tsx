import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { AppHeader } from '@/components/AppHeader'
import { ScoreStrip } from '@/components/ScoreStrip'
import { AgentProvider } from '@/features/agent/components/AgentProvider'
import { LeagueContext } from '@/features/league/hooks/use-league'

import { getLeague } from './-league'

import appCss from '../styles.css?url'

/** Loaded once per page load, so every screen shows the same league. */
export const Route = createRootRoute({
  loader: () => getLeague(),
  staleTime: Infinity,
  preloadStaleTime: Infinity,
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1, viewport-fit=cover',
      },
      { title: 'HoopSide' },
      {
        name: 'description',
        content:
          'Basketball scores, and an agent that answers with tables, charts and score cards.',
      },
      { name: 'theme-color', content: '#000000' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    ],
  }),
  shellComponent: RootDocument,
  component: App,
  notFoundComponent: () => <p>There is no page here.</p>,
})

function App() {
  return (
    <LeagueContext value={Route.useLoaderData()}>
      <AgentProvider>
        <AppHeader />
        <ScoreStrip />
        <main className="mx-auto grid max-w-[77.5rem] items-start gap-6 px-[clamp(14px,2.4vw,32px)] pt-6 pb-12 min-[940px]:grid-cols-[minmax(0,1fr)_340px]">
          <Outlet />
        </main>
      </AgentProvider>
    </LeagueContext>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
