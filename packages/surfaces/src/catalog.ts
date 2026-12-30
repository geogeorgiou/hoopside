import {
  ActionSchema,
  ChildListSchema,
  DataBindingSchema,
  DynamicBooleanSchema,
  DynamicNumberSchema,
  DynamicStringListSchema,
  DynamicStringSchema,
} from '@a2ui/web_core/v0_9'
import { z } from 'zod'

/**
 * The A2UI catalog HoopSide draws with. The agent names it when it creates a
 * surface; the client answers to it.
 */
export const CATALOG_ID = 'https://hoopside.app/a2ui/catalog/v1'

/** One stat of a `TeamPolygon`: both averages as printed, and as distances. */
const polygonAxisSchema = z.object({
  label: z.string(),
  left: z.string(),
  right: z.string(),
  /** Distance from the centre, 0 to 100. */
  leftShare: z.number().min(0).max(100),
  rightShare: z.number().min(0).max(100),
})

/**
 * Component schemas, free of React: the client pairs each with a renderer, and
 * `component()` holds the agent to the same props.
 * `Dynamic*` props take a literal or a binding into the surface's data model
 * (`{ path: 'name' }`), which A2UI resolves before the renderer sees it.
 */
export const catalogDefinitions = {
  Stack: {
    description: 'Lays its children out top to bottom.',
    props: z.object({ children: ChildListSchema }),
  },
  Headline: {
    description: 'The answer in one line, with an optional line under it.',
    props: z.object({
      title: DynamicStringSchema,
      note: DynamicStringSchema.optional(),
    }),
  },
  StatTable: {
    description: 'A table of players or teams. Its children are StatRows.',
    props: z.object({
      label: DynamicStringSchema,
      columns: DynamicStringListSchema,
      children: ChildListSchema,
    }),
  },
  StatRow: {
    description: 'One row: a team badge, a name and one cell per column.',
    props: z.object({
      teamId: DynamicStringSchema,
      name: DynamicStringSchema,
      cells: DynamicStringListSchema,
      /** The column that decides the ranking, counted from 0. */
      strong: DynamicNumberSchema.optional(),
    }),
  },
  BarList: {
    description: 'A ranking drawn as bars. Its children are Bars.',
    props: z.object({ children: ChildListSchema }),
  },
  Bar: {
    description: 'One bar: a team badge, a name, a value and its length.',
    props: z.object({
      teamId: DynamicStringSchema,
      name: DynamicStringSchema,
      value: DynamicStringSchema,
      /** Length against the largest value, 0 to 100. */
      share: DynamicNumberSchema,
      lead: DynamicBooleanSchema,
    }),
  },
  StatTabs: {
    description:
      'Shows one of its children at a time. The chosen tab is bound both ways to the data model, so switching never leaves the browser.',
    props: z.object({
      label: DynamicStringSchema,
      /** One per child, in the same order. */
      options: DynamicStringListSchema,
      /** The option on show. */
      value: DynamicStringSchema,
      children: ChildListSchema,
    }),
  },
  Duel: {
    description: 'Two players side by side. Its children are DuelRows.',
    props: z.object({
      leftTeamId: DynamicStringSchema,
      leftName: DynamicStringSchema,
      rightTeamId: DynamicStringSchema,
      rightName: DynamicStringSchema,
      children: ChildListSchema,
    }),
  },
  DuelRow: {
    description: 'One stat compared, with a bar growing out on each side.',
    props: z.object({
      label: DynamicStringSchema,
      left: DynamicStringSchema,
      right: DynamicStringSchema,
      leftShare: DynamicNumberSchema,
      rightShare: DynamicNumberSchema,
    }),
  },
  TeamPolygon: {
    description:
      'Two teams’ season averages as overlapping shapes, one corner per stat.',
    props: z.object({
      leftTeamId: DynamicStringSchema,
      leftName: DynamicStringSchema,
      rightTeamId: DynamicStringSchema,
      rightName: DynamicStringSchema,
      /** Clockwise from the top. A shape needs at least three. */
      axes: z.union([z.array(polygonAxisSchema).min(3), DataBindingSchema]),
    }),
  },
  ScoreGrid: {
    description: 'Lays score cards out in columns, one on a phone.',
    props: z.object({ children: ChildListSchema }),
  },
  ScoreCard: {
    description: 'One final score, with a button that opens the game.',
    props: z.object({
      day: DynamicStringSchema,
      awayTeamId: DynamicStringSchema,
      awayScore: DynamicNumberSchema,
      awayRecord: DynamicStringSchema,
      homeTeamId: DynamicStringSchema,
      homeScore: DynamicNumberSchema,
      homeRecord: DynamicStringSchema,
      action: ActionSchema,
    }),
  },
  NextQuestions: {
    description: 'What to ask next. Its children are QuestionButtons.',
    props: z.object({ children: ChildListSchema }),
  },
  QuestionButton: {
    description: 'A question that is asked when pressed.',
    props: z.object({
      question: DynamicStringSchema,
      action: ActionSchema,
    }),
  },
  Provenance: {
    description: 'Where the numbers come from and how the answer was built.',
    props: z.object({
      source: DynamicStringSchema,
      steps: DynamicStringListSchema,
    }),
  },
} as const

export type ComponentName = keyof typeof catalogDefinitions
export type ComponentProps<Name extends ComponentName> = z.input<
  (typeof catalogDefinitions)[Name]['props']
>
