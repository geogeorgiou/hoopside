import type { League } from '@hoopside/league'

import { leagueDay } from './day'

const RETRY_AFTER = 5 * 60 * 1000

interface DailyLeagueOptions {
  load: (now: Date) => Promise<League>
  /** What to show when nothing has ever loaded. */
  fallback: () => League
  now?: () => Date
}

/**
 * Keeps one league in memory and loads a new one at most once per league day,
 * when somebody asks. Everyone who asks meanwhile waits for the same load. A
 * failed load leaves the older league in place, and is tried again when
 * somebody asks five minutes later. The function it returns never rejects.
 */
export function createDailyLeague({
  load,
  fallback,
  now = () => new Date(),
}: DailyLeagueOptions): () => Promise<League> {
  let loaded: { league: League; day: string } | undefined
  let loading: Promise<League> | undefined
  let retryAt = 0

  const newest = () => loaded?.league ?? fallback()

  const refresh = async (at: Date): Promise<League> => {
    try {
      loaded = { league: await load(at), day: leagueDay(at) }
    } catch (error) {
      retryAt = now().getTime() + RETRY_AFTER
      console.error('Loading the league failed:', error)
    }
    return newest()
  }

  return async () => {
    if (loading) return loading
    const at = now()
    if (loaded?.day === leagueDay(at) || at.getTime() < retryAt) return newest()
    loading = refresh(at).finally(() => {
      loading = undefined
    })
    return loading
  }
}
