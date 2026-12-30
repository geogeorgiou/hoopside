import { z } from 'zod'

export const CONFERENCES = ['East', 'West'] as const
export type Conference = (typeof CONFERENCES)[number]

/** What the league counts about a player, in the order a comparison shows it. */
export const STATS = [
  'points',
  'rebounds',
  'assists',
  'fieldGoals',
  'threes',
  'blocks',
] as const
export type Stat = (typeof STATS)[number]

export const STAT_LABELS: Record<Stat, string> = {
  points: 'Points',
  rebounds: 'Rebounds',
  assists: 'Assists',
  fieldGoals: 'Field goal %',
  threes: 'Threes made',
  blocks: 'Blocks',
}

/** What the league counts about a team, in the order a comparison shows it. */
export const TEAM_STATS = [
  'points',
  'rebounds',
  'assists',
  'fieldGoals',
  'blocks',
] as const satisfies readonly Stat[]
export type TeamStat = (typeof TEAM_STATS)[number]

/** The stats a single game keeps for its leaders. */
export const LINE_STATS = ['points', 'rebounds', 'assists'] as const
export type LineStat = (typeof LINE_STATS)[number]

const hexColor = z.string().regex(/^#[0-9A-F]{6}$/)
const isoDate = z.string().date()

export const teamSchema = z.object({
  /** The three-letter code, which also names the team's logo file. */
  id: z.string().regex(/^[A-Z]{3}$/),
  name: z.string().min(1),
  /** The team's colour and the ink that stays readable on it. */
  color: hexColor,
  ink: hexColor,
  conference: z.enum(CONFERENCES),
  seed: z.number().int().min(1).max(15),
  wins: z.number().int().nonnegative(),
  losses: z.number().int().nonnegative(),
  gamesBehind: z.number().nonnegative(),
  /**
   * Per game, except field goals, which is a percentage. All zero before the
   * team's first game.
   */
  averages: z.object({
    points: z.number(),
    rebounds: z.number(),
    assists: z.number(),
    fieldGoals: z.number(),
    blocks: z.number(),
  }),
})
export type Team = z.infer<typeof teamSchema>

export const playerSchema = z.object({
  name: z.string().min(1),
  teamId: teamSchema.shape.id,
  games: z.number().int().positive(),
  /** Per game, except field goals, which is a percentage. */
  averages: z.object({
    points: z.number(),
    rebounds: z.number(),
    assists: z.number(),
    fieldGoals: z.number(),
    threes: z.number(),
    blocks: z.number(),
  }),
})
export type Player = z.infer<typeof playerSchema>

export const gameLeaderSchema = z.object({
  name: z.string().min(1),
  jersey: z
    .string()
    .regex(/^\d{1,2}$/)
    .optional(),
  points: z.number().int().nonnegative(),
  rebounds: z.number().int().nonnegative(),
  assists: z.number().int().nonnegative(),
})
export type GameLeader = z.infer<typeof gameLeaderSchema>

const sideSchema = z.object({
  teamId: teamSchema.shape.id,
  score: z.number().int().positive(),
  /** Wins and losses after this game. The NBA Cup final counts for neither. */
  record: z
    .string()
    .regex(/^\d+-\d+$/)
    .optional(),
  /** Only loaded for the latest day. */
  leader: gameLeaderSchema.optional(),
})
export type Side = z.infer<typeof sideSchema>

/** One finished game. */
export const gameSchema = z
  .object({
    id: z.string().min(1),
    date: isoDate,
    away: sideSchema,
    home: sideSchema,
    /** Written by hand in the saved copy; every other game gets a plain one. */
    headline: z.string().min(1).optional(),
    story: z.string().min(1).optional(),
    /** Its hand-picked place among the day's top games, best first. */
    featured: z.number().int().positive().optional(),
  })
  .refine(({ away, home }) => away.score !== home.score, 'A game has a winner')
export type Game = z.infer<typeof gameSchema>

export const mvpRaceSchema = z.object({
  source: z.string().min(1),
  /** When the ranking came out, if its source says so. */
  date: isoDate.optional(),
  /** Best first, at least three. Empty while nobody publishes a ranking. */
  names: z.union([
    z.array(z.string().min(1)).min(3),
    z.array(z.string()).length(0),
  ]),
})

/** Where the league came from, and how old it is. */
export const originSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('live'),
    source: z.string().min(1),
    updatedAt: z.string().datetime(),
  }),
  z.object({
    kind: z.literal('saved'),
    source: z.string().min(1),
    savedOn: isoDate,
    /** Where the teams' averages came from, if not from `source`. */
    teamAveragesSource: z.string().min(1).optional(),
  }),
])

const TEAM_COUNT = 30

function repeated(values: readonly string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) !== index)
}

/**
 * Everything HoopSide knows at one moment, as plain data. It is valid as a
 * whole or not at all: every name and code in it leads somewhere.
 */
export const leagueSchema = z
  .object({
    origin: originSchema,
    teams: z.array(teamSchema).length(TEAM_COUNT),
    players: z.array(playerSchema).min(1),
    /** How many games a player needs to be ranked among season leaders. */
    minimumGames: z.number().int().nonnegative(),
    games: z.array(gameSchema).min(1),
    mvpRace: mvpRaceSchema,
  })
  .superRefine(({ teams, players, games, mvpRace }, context) => {
    const report = (problem: string, values: readonly string[]) => {
      if (values.length === 0) return
      context.addIssue({
        code: 'custom',
        message: `${problem}: ${values.join(', ')}`,
      })
    }
    const teamIds = teams.map(({ id }) => id)
    const names = players.map(({ name }) => name)
    report('Repeated teams', repeated(teamIds))
    report('Repeated players', repeated(names))
    report('Repeated games', repeated(games.map(({ id }) => id)))
    report(
      'Unknown teams',
      [
        ...players.map(({ teamId }) => teamId),
        ...games.flatMap(({ away, home }) => [away.teamId, home.teamId]),
      ].filter((id) => !teamIds.includes(id)),
    )
    report(
      'Players in the MVP race without averages',
      mvpRace.names.filter((name) => !names.includes(name)),
    )
  })
export type League = z.infer<typeof leagueSchema>
