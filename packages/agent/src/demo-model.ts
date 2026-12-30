import { BaseLlm } from '@google/adk'
import type { BaseLlmConnection, LlmRequest, LlmResponse } from '@google/adk'
import {
  CONFERENCES,
  LINE_STATS,
  STATS,
  fold,
  latestDate,
  loadedDays,
  weekday,
} from '@hoopside/league'
import type { League } from '@hoopside/league'
import { dateIn, playersIn, teamsIn } from '@hoopside/stats'

export const DEMO_MODEL = 'hoopside-demo'

function help(league: League): string {
  return `I can’t answer that from the data I have. I know the scores of games played ${loadedDays(league)}, standings, the MVP race and averages for teams and top scorers.`
}

const STAT_WORDS: Record<(typeof STATS)[number], RegExp> = {
  assists: /assist/,
  rebounds: /rebound/,
  blocks: /block/,
  threes: /three|3-point|\b3s\b/,
  fieldGoals: /field goal|shooting|percentage/,
  points: /point|scor/,
}

/** Two teams are compared by season only when a question sounds like it. */
const SEASON_WORDS = /\bcompar|\bseason\b|\bbetter\b|\baverag/
const GAME_WORDS = /\b(won|win|beat|happened)\b/

export interface ToolCall {
  name: string
  args: Record<string, unknown>
}

/** The tool call a question asks for, or nothing to answer with help. */
export function interpret(
  league: League,
  question: string,
): ToolCall | undefined {
  const text = fold(question)
  const players = playersIn(league, question)
  const teams = teamsIn(league, question)
  const date =
    dateIn(league, question) ??
    (/last night|yesterday/.test(text) ? latestDate(league) : undefined)
  const onDay = date ? { date } : {}

  if (/\bmvp\b/.test(text)) return { name: 'show_mvp_race', args: {} }
  if (players.length > 1) {
    const [first, second] = players
    return { name: 'compare_players', args: { first, second } }
  }
  if (players.length === 1) {
    return { name: 'show_player', args: { player: players[0] } }
  }
  if (teams.length > 1) {
    const [first, second] = teams.map(({ name }) => name)
    if (!date && SEASON_WORDS.test(text) && !GAME_WORDS.test(text)) {
      return { name: 'compare_teams', args: { first, second } }
    }
    return { name: 'show_game', args: { first, second, ...onDay } }
  }
  if (teams.length === 1) {
    return { name: 'show_team', args: { team: teams[0].name } }
  }

  const conference = CONFERENCES.find((name) =>
    new RegExp(`\\b${name.toLowerCase()}\\b`).test(text),
  )
  if (conference || /standing|seed|best team|best record/.test(text)) {
    return { name: 'show_standings', args: conference ? { conference } : {} }
  }
  if (/clos|tight/.test(text)) {
    return {
      name: 'show_games_by_margin',
      args: { order: 'closest', ...onDay },
    }
  }
  if (/biggest|blowout|margin/.test(text)) {
    return {
      name: 'show_games_by_margin',
      args: { order: 'biggest', ...onDay },
    }
  }

  const stat = STATS.find((key) => STAT_WORDS[key].test(text))
  const dayStat = LINE_STATS.find((key) => key === stat)
  const latestDay = weekday(latestDate(league)).toLowerCase()
  if (dayStat && (text.includes(latestDay) || /night|yesterday/.test(text))) {
    return { name: 'show_day_leaders', args: { stat: dayStat } }
  }
  if (stat) return { name: 'show_season_leaders', args: { stat } }
  if (/best|night|perform/.test(text)) {
    return { name: 'show_best_nights', args: {} }
  }
  return undefined
}

/** What to say once a tool has answered: the surface already says the rest. */
const CLOSINGS: Record<string, string> = {
  show_mvp_race: 'Pick two of them and I’ll put them side by side.',
  compare_players: 'The longer bar is ahead in each category.',
  compare_teams: 'The further out a corner, the closer to the league’s best.',
  show_player: 'Ask me to compare them with anyone on the scoring list.',
  show_season_leaders: 'Switch tabs to see who leads in the other stats.',
  show_day_leaders: 'That’s one night. The season list can look different.',
  show_best_nights: 'Ask about any of these players for their season.',
  show_standings: 'Ask about any team for its latest games.',
  show_games_by_margin: 'Open a game to see it on the Scores screen.',
  show_team: 'Open a game to see it on the Scores screen.',
  show_game: 'Open the game to see it on the Scores screen.',
}

/**
 * A scripted stand-in for Gemini, used when no API key is set.
 *
 * It is a real ADK model: it reads the conversation, calls the agent's tools
 * and streams a reply, so AG-UI and A2UI work exactly as they do with Gemini.
 * Only the understanding is faked, with a few keyword rules.
 */
export class DemoModel extends BaseLlm {
  constructor(private readonly league: League) {
    super({ model: DEMO_MODEL })
  }

  override async *generateContentAsync(
    { contents }: LlmRequest,
    stream = false,
  ): AsyncGenerator<LlmResponse, void> {
    const parts = contents.at(-1)?.parts ?? []
    const answered = parts.find((part) => part.functionResponse)
    let reply: string
    if (answered?.functionResponse) {
      const { name = '', response } = answered.functionResponse
      reply =
        typeof response?.error === 'string'
          ? response.error
          : (CLOSINGS[name] ?? '')
    } else {
      const call = interpret(
        this.league,
        parts.map((part) => part.text ?? '').join(''),
      )
      if (call) {
        yield { content: { role: 'model', parts: [{ functionCall: call }] } }
        return
      }
      reply = help(this.league)
    }

    if (stream) {
      for (const word of reply.match(/\S+\s*/g) ?? []) {
        yield { ...say(word), partial: true }
      }
    }
    yield say(reply)
  }

  override connect(): Promise<BaseLlmConnection> {
    return Promise.reject(new Error('The demo model has no live mode.'))
  }
}

function say(text: string): LlmResponse {
  return { content: { role: 'model', parts: [{ text }] } }
}
