import type { League } from '@hoopside/league'
import { createContext, use } from 'react'

export const LeagueContext = createContext<League | null>(null)

/** The league this page was loaded with. It stays the same until a refresh. */
export function useLeague(): League {
  const league = use(LeagueContext)
  if (!league) throw new Error('useLeague needs a LeagueContext above it')
  return league
}
