import { createDailyLeague, fetchLeague } from '@hoopside/espn'
import { savedLeague } from '@hoopside/league'
import type { League } from '@hoopside/league'
import { z } from 'zod'

const source = z
  .enum(['espn', 'saved'])
  .default('espn')
  .parse(process.env.LEAGUE_SOURCE?.trim() || undefined, {
    path: ['LEAGUE_SOURCE'],
  })

/**
 * The one league every page and every answer on this server reads: ESPN's, or
 * the saved copy when `LEAGUE_SOURCE` says so.
 */
export const loadLeague: () => Promise<League> =
  source === 'saved'
    ? () => Promise.resolve(savedLeague())
    : createDailyLeague({ load: fetchLeague, fallback: savedLeague })
