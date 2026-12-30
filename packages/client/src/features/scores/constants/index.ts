import { z } from 'zod'

/**
 * The Scores screen's URL: `/?date=2026-12-28&game=…`. What can't be a day is
 * dropped here; `selectGame` deals with days and games that aren't loaded.
 */
export const scoresSearchSchema = z.object({
  date: z.string().date().optional().catch(undefined),
  game: z.string().optional().catch(undefined),
})
