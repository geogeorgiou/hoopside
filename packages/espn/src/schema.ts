import { z } from 'zod'

/**
 * The parts of ESPN's responses that HoopSide reads. ESPN documents none of
 * this, so a response that no longer fits is refused rather than guessed at.
 */

const teamSchema = z.object({
  /** Missing for some preseason guests from abroad. */
  abbreviation: z.string().default(''),
})

const competitorSchema = z.object({
  homeAway: z.enum(['home', 'away']),
  score: z.string(),
  team: teamSchema,
  /** Missing for All-Star teams, and in the NBA Cup final. */
  records: z
    .array(z.object({ type: z.string(), summary: z.string() }))
    .default([]),
  /** Missing until a game starts. */
  leaders: z
    .array(
      z.object({
        name: z.string(),
        leaders: z.array(z.object({ athlete: z.object({ id: z.string() }) })),
      }),
    )
    .default([]),
})

const eventSchema = z.object({
  id: z.string(),
  /** A moment in UTC, without seconds. */
  date: z.string().refine((date) => !Number.isNaN(Date.parse(date))),
  /** Type 1 is the preseason. */
  season: z.object({ year: z.number().int(), type: z.number().int() }),
  status: z.object({ type: z.object({ name: z.string() }) }),
  competitions: z
    .array(z.object({ competitors: z.array(competitorSchema).length(2) }))
    .length(1),
})
export type Event = z.infer<typeof eventSchema>

export const scoreboardSchema = z.object({ events: z.array(eventSchema) })

export const boxScoreSchema = z.object({
  boxscore: z.object({
    players: z.array(
      z.object({
        statistics: z.array(
          z.object({
            names: z.array(z.string()),
            athletes: z.array(
              z.object({
                athlete: z.object({
                  id: z.string(),
                  displayName: z.string(),
                  jersey: z.string().optional(),
                }),
                /** One per name, or none for a player who didn't play. */
                stats: z.array(z.string()),
              }),
            ),
          }),
        ),
      }),
    ),
  }),
})
export type BoxScore = z.infer<typeof boxScoreSchema>

export const standingsSchema = z.object({
  children: z.array(
    z.object({
      standings: z.object({
        entries: z.array(
          z.object({
            team: teamSchema,
            stats: z.array(
              z.object({ name: z.string(), value: z.number().optional() }),
            ),
          }),
        ),
      }),
    }),
  ),
})
export type Standings = z.infer<typeof standingsSchema>

export const averagesSchema = z.object({
  /** What the values of every athlete mean, by category. */
  categories: z.array(
    z.object({ name: z.string(), names: z.array(z.string()) }),
  ),
  athletes: z.array(
    z.object({
      athlete: z.object({
        id: z.string(),
        displayName: z.string(),
        /** Missing for a player without a team. */
        teamShortName: z.string().optional(),
      }),
      categories: z.array(
        z.object({ name: z.string(), values: z.array(z.number().nullable()) }),
      ),
    }),
  ),
})
export type Averages = z.infer<typeof averagesSchema>

export const teamAveragesSchema = z.object({
  /** Every category comes twice, and only the first time with names. */
  categories: z.array(
    z.object({ name: z.string(), names: z.array(z.string()).default([]) }),
  ),
  teams: z.array(
    z.object({
      team: teamSchema,
      categories: z.array(
        z.object({
          name: z.string(),
          /**
           * "0" for the team's own numbers, "900" for its opponents'. Missing
           * for the difference between the two.
           */
          splitId: z.string().optional(),
          values: z.array(z.number().nullable()),
        }),
      ),
    }),
  ),
})
export type TeamAverages = z.infer<typeof teamAveragesSchema>

export const futuresSchema = z.object({
  items: z.array(
    z.object({
      name: z.string(),
      futures: z.array(
        z.object({
          provider: z.object({ name: z.string() }),
          /** Shortest odds first. Bets on a team have no athlete. */
          books: z.array(
            z.object({ athlete: z.object({ $ref: z.string() }).optional() }),
          ),
        }),
      ),
    }),
  ),
})
export type Futures = z.infer<typeof futuresSchema>
