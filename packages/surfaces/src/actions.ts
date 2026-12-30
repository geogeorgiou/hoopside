import { z } from 'zod'

/**
 * What a surface's buttons can ask for. Both are settled in the browser:
 * `ask` sends the question as if the fan had typed it, and `open_game` goes to
 * the Scores screen, so looking around costs no model call.
 */
export const surfaceActionSchema = z.discriminatedUnion('name', [
  z.object({
    name: z.literal('ask'),
    context: z.object({ question: z.string().min(1).max(200) }),
  }),
  z.object({
    name: z.literal('open_game'),
    context: z.object({ gameId: z.string() }),
  }),
])

export type SurfaceAction = z.infer<typeof surfaceActionSchema>
