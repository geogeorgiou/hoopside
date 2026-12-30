import { Link } from '@tanstack/react-router'
import { cn } from 'cn'

import { LastUpdate } from '@/features/league/components/LastUpdate'

import { tabClasses } from './ui/tabs'

const TAB = cn(tabClasses, 'text-lg')

export function AppHeader() {
  return (
    <header className="bg-court">
      <div className="mx-auto flex max-w-[77.5rem] flex-wrap items-center gap-x-[clamp(20px,4vw,48px)] px-[clamp(14px,2.4vw,32px)] py-1">
        <Link
          to="/"
          className="flex items-center gap-2.5 display text-[1.75rem]"
        >
          <img src="/favicon.svg" alt="" width={34} height={34} />
          HoopSide
        </Link>
        <nav aria-label="Main" className="flex gap-6">
          <Link
            to="/"
            className={TAB}
            activeOptions={{ exact: true, includeSearch: false }}
          >
            Scores
          </Link>
          <Link to="/agent" className={TAB}>
            Agent
          </Link>
        </nav>
        <p className="ml-auto text-[0.9375rem] text-muted-foreground">
          <LastUpdate />
        </p>
      </div>
    </header>
  )
}
