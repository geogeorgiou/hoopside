import { validateA2UIComponents } from '@ag-ui/a2ui-toolkit'
import { EventType } from '@ag-ui/client'
import type { BaseEvent, Message } from '@ag-ui/client'
import { savedLeague } from '@hoopside/league'
import type { League } from '@hoopside/league'
import { CATALOG_ID, catalogDefinitions } from '@hoopside/surfaces'
import type { ComponentName } from '@hoopside/surfaces'
import { lastValueFrom, toArray } from 'rxjs'
import { describe, expect, it } from 'vite-plus/test'

import { HoopSideAgent } from '../../src'

/** Whole runs over AG-UI, on the scripted demo model: no key, no network. */
const DEMO = { mode: 'demo', geminiModel: '' } as const
const saved = savedLeague()
const agent = new HoopSideAgent(() => Promise.resolve(saved), DEMO)

type RunEvent = BaseEvent & Record<string, unknown>

async function ask(
  question: string,
  before: Message[] = [],
  answering = agent,
) {
  const events = await lastValueFrom<RunEvent[]>(
    answering
      .run({
        threadId: 'thread',
        runId: 'run',
        messages: [...before, { id: 'q', role: 'user', content: question }],
        state: {},
        tools: [],
        context: [],
        forwardedProps: {},
      })
      .pipe(toArray()),
  )
  const of = (type: EventType) => events.filter((event) => event.type === type)
  return {
    types: events.map(({ type }) => type),
    tools: of(EventType.TOOL_CALL_START).map((event) => event.toolCallName),
    results: of(EventType.TOOL_CALL_RESULT).map(
      ({ content }) => JSON.parse(content as string) as Result,
    ),
    text: of(EventType.TEXT_MESSAGE_CONTENT)
      .map(({ delta }) => delta)
      .join(''),
  }
}

async function surfaceFor(question: string): Promise<string> {
  const { results } = await ask(question)
  return JSON.stringify(results[0].a2ui_operations)
}

interface Result {
  summary?: string
  error?: string
  a2ui_operations?: Operation[]
}

interface Operation {
  createSurface?: { surfaceId: string; catalogId: string }
  updateComponents?: {
    components: ({ id: string; component: ComponentName } & Record<
      string,
      unknown
    >)[]
  }
  updateDataModel?: { value: Record<string, unknown> }
}

const QUESTIONS: [question: string, tool: string, headline: string][] = [
  [
    'Who leads the MVP race?',
    'show_mvp_race',
    'Wembanyama leads the MVP race, ahead of Dončić',
  ],
  [
    'Compare Flagg and Dončić',
    'compare_players',
    'Flagg leads in 4 of 6 categories',
  ],
  [
    'Compare the Lakers and the Celtics',
    'compare_teams',
    'Lakers lead in 3 of 5 categories',
  ],
  [
    'Lakers vs Celtics this season',
    'compare_teams',
    'Lakers lead in 3 of 5 categories',
  ],
  [
    'What happened when the Bulls played the Hawks this season?',
    'show_game',
    'Hawks hold off Bulls',
  ],
  [
    'Compare the Bulls and the Hawks on Dec 29',
    'show_game',
    'Hawks hold off Bulls',
  ],
  [
    'How is Flagg playing?',
    'show_player',
    'Flagg scored 39 on Tuesday, above a 28.0 season average',
  ],
  [
    'How is LeBron playing?',
    'show_player',
    'LeBron James had 16 points, 10 rebounds and 11 assists on Tuesday',
  ],
  [
    'Who leads the league in assists?',
    'show_season_leaders',
    'Among top scorers, Nikola Jokić leads with 8.9 assists a game',
  ],
  [
    'Who had the most rebounds on Tuesday?',
    'show_day_leaders',
    'Daniels had the most rebounds on Tuesday: 15',
  ],
  [
    'Who had the best night on Tuesday?',
    'show_best_nights',
    'Cooper Flagg had Tuesday’s best night: 39 points, 11 rebounds, 10 assists',
  ],
  [
    'Who leads the East?',
    'show_standings',
    'The Celtics lead the East at 24-8',
  ],
  [
    'Which games were closest?',
    'show_games_by_margin',
    'Two games were decided by one point',
  ],
  [
    'What was the biggest win?',
    'show_games_by_margin',
    'The 76ers had the biggest win, by 43',
  ],
  [
    'How are the Lakers doing?',
    'show_team',
    'The Lakers are 25-8, number 2 in the West',
  ],
  [
    'What happened in Bulls vs Hawks?',
    'show_game',
    'Hawks hold off Bulls by a single point',
  ],
  [
    'What happened in Pelicans vs Raptors?',
    'show_game',
    'Raptors beat Pelicans by 13',
  ],
]

describe.each(QUESTIONS)('%s', (question, tool, headline) => {
  it(`answers with ${tool}`, async () => {
    const { types, tools, results, text } = await ask(question)
    expect(types[0]).toBe('RUN_STARTED')
    expect(types.at(-1)).toBe('RUN_FINISHED')
    expect(tools).toEqual([tool])
    expect(results[0].summary).toContain(headline)
    expect(text).not.toBe('')
  })

  it('draws a valid surface from our catalog', async () => {
    const { results } = await ask(question)
    const operations = results[0].a2ui_operations ?? []
    const [{ createSurface }, { updateComponents }, { updateDataModel }] =
      operations
    const components = updateComponents?.components ?? []
    const data = updateDataModel?.value ?? {}

    expect(createSurface?.catalogId).toBe(CATALOG_ID)
    expect(validateA2UIComponents({ components, data }).errors).toEqual([])
    for (const { id, component, ...props } of components) {
      const parsed = catalogDefinitions[component].props
        .strict()
        .safeParse(props)
      expect(parsed.error?.issues ?? [], `${id} (${component})`).toEqual([])
    }
  })
})

describe('the conversation', () => {
  it('admits what it doesn’t know, in words only', async () => {
    const { tools, text } = await ask('Will it rain tomorrow?')
    expect(tools).toEqual([])
    expect(text).toContain('I can’t answer that')
  })

  it('says why when a tool can’t answer', async () => {
    const { results, text } = await ask('Bulls vs Lakers')
    expect(results[0].error).toContain('did not play each other')
    expect(text).toBe(results[0].error)
  })

  it('credits the team averages in the saved copy to where they came from', async () => {
    const answer = await surfaceFor('Compare the Lakers and the Celtics')
    expect(answer).toContain('ESPN team averages, Dec 30.')
    expect(answer).not.toContain('NBA.com')
  })

  it('asks about the last meeting only when there was one', async () => {
    const meeting = 'What happened when the'
    expect(await surfaceFor('Compare the Bulls and the Hawks')).toContain(
      meeting,
    )
    expect(await surfaceFor('Compare the Bulls and the Lakers')).not.toContain(
      meeting,
    )
  })

  it('compares no team that has yet to play', async () => {
    const teams = saved.teams.map((team) =>
      team.id === 'LAL' ? { ...team, wins: 0, losses: 0 } : team,
    )
    const early = new HoopSideAgent(
      () => Promise.resolve({ ...saved, teams }),
      DEMO,
    )
    const { results } = await ask('Compare the Lakers and Celtics', [], early)
    expect(results[0].error).toContain('Lakers have not played')
  })

  it('picks up from the messages alone, on an agent that never saw them', async () => {
    const { tools } = await ask('How are the Lakers doing?', [
      { id: '1', role: 'user', content: 'Who leads the East?' },
      {
        id: '2',
        role: 'tool',
        toolCallId: 'x',
        content: '{"summary":"On screen: The Celtics lead the East."}',
      },
      { id: '3', role: 'assistant', content: 'Ask about any team.' },
    ])
    expect(tools).toEqual(['show_team'])
  })

  it('gives every surface its own id', async () => {
    const ids = await Promise.all(
      [1, 2].map(async () => {
        const { results } = await ask('Who leads the East?')
        return results[0].a2ui_operations?.[0].createSurface?.surfaceId
      }),
    )
    expect(new Set(ids).size).toBe(2)
  })
})

describe('the league behind an answer', () => {
  const [first] = saved.games
  const live: League = {
    ...saved,
    origin: {
      kind: 'live',
      source: 'ESPN',
      updatedAt: '2027-01-02T15:00:00.000Z',
    },
    games: [
      { ...first, date: '2027-01-01', headline: undefined, story: undefined },
    ],
    mvpRace: { source: 'DraftKings odds, via ESPN', names: [] },
  }

  it('is read again for every question', async () => {
    let league = saved
    const changing = new HoopSideAgent(() => Promise.resolve(league), DEMO)
    const question = 'Bulls vs Hawks'
    const before = await ask(question, [], changing)
    league = live
    const after = await ask(question, [], changing.clone())
    expect(before.results[0].summary).toContain('Hawks hold off Bulls')
    expect(after.results[0].summary).toContain('Hawks beat Bulls by 1')
  })

  it('decides the days and the source an answer names', async () => {
    const today = new HoopSideAgent(() => Promise.resolve(live), DEMO)
    const { results } = await ask('How are the Hawks doing?', [], today)
    const answer = JSON.stringify(results[0].a2ui_operations)
    expect(answer).toContain('They won 1 of their last 1 game.')
    expect(answer).toContain('ESPN scores and standings, Jan 2.')
    expect(answer).not.toContain('December')
    expect(answer).not.toContain('NBA.com')

    const friday = await ask('Who had the most rebounds on Friday?', [], today)
    expect(friday.tools).toEqual(['show_day_leaders'])
  })

  it('may hold several meetings of two teams, and many close games', async () => {
    const older = { ...first, id: 'older', date: '2026-11-02' }
    const season: League = {
      ...live,
      games: [
        ...live.games,
        { ...older, headline: undefined, story: undefined },
        ...['a', 'b', 'c'].map((id) => ({ ...older, id })),
      ],
    }
    const today = new HoopSideAgent(() => Promise.resolve(season), DEMO)
    const last = await ask('Bulls vs Hawks', [], today)
    expect(last.results[0].summary).toContain('also met on Nov 2, 2026')
    const drawn = JSON.stringify(last.results[0].a2ui_operations)
    expect(drawn).toContain('Friday, Jan 1')

    const earlier = await ask('Bulls vs Hawks on Nov 2', [], today)
    expect(JSON.stringify(earlier.results[0].a2ui_operations)).toContain(
      'Monday, Nov 2',
    )
    const close = await ask('Which games were closest?', [], today)
    expect(close.results[0].summary).toContain('5 games were decided')
    const day = await ask('Which games were closest on Nov 2?', [], today)
    expect(day.results[0].summary).toContain('4 games were decided')
  })

  it('may have no MVP race, or no games for a team', async () => {
    const today = new HoopSideAgent(() => Promise.resolve(live), DEMO)
    const race = await ask('Who leads the MVP race?', [], today)
    expect(race.results[0].error).toContain('no MVP ranking')
    const idle = await ask('How are the Lakers doing?', [], today)
    expect(JSON.stringify(idle.results[0])).toContain('They didn’t play on')
  })
})
