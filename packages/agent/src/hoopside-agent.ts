import { AbstractAgent, EventType } from '@ag-ui/client'
import type { BaseEvent, RunAgentInput } from '@ag-ui/client'
import {
  InMemorySessionService,
  LogLevel,
  Runner,
  StreamingMode,
  setLogLevel,
} from '@google/adk'
import type { Event } from '@google/adk'
import type { League } from '@hoopside/league'
import { Observable } from 'rxjs'

import { AGENT_NAME, SHOWN_KEY, createAgent } from './agent'
import { readConfig } from './config'
import type { AgentConfig } from './config'
import { readConversation } from './history'

/** There are no accounts: a fan is told apart by their thread alone. */
const USER = 'fan'
/** One call to pick a tool, one to talk about it, and some room to recover. */
const MAX_MODEL_CALLS = 6

/** Hands over the league as it is now. */
export type LoadLeague = () => Promise<League>

/**
 * The agent as AG-UI sees it. It runs Google ADK in this very process instead
 * of behind a URL, so the whole app is one deployment. It asks for the league
 * once per answer, so an answer never mixes two days' data.
 */
export class HoopSideAgent extends AbstractAgent {
  private loadLeague: LoadLeague
  private config: AgentConfig
  private abortController = new AbortController()

  constructor(loadLeague: LoadLeague, config: AgentConfig = readConfig()) {
    super({ description: 'Answers questions about teams, players and games.' })
    setLogLevel(LogLevel.WARN)
    this.loadLeague = loadLeague
    this.config = config
  }

  /** Error details may name a key or a quota, so they stay on the server. */
  override run(input: RunAgentInput): Observable<BaseEvent> {
    const abort = new AbortController()
    this.abortController = abort
    return new Observable((subscriber) => {
      const pump = async () => {
        const run = { threadId: input.threadId, runId: input.runId }
        subscriber.next({ type: EventType.RUN_STARTED, ...run })
        try {
          for await (const event of this.answer(input, abort.signal)) {
            subscriber.next(event)
          }
          subscriber.next({ type: EventType.RUN_FINISHED, ...run })
        } catch (error) {
          console.error('HoopSide agent run failed:', error)
          subscriber.next({
            type: EventType.RUN_ERROR,
            message: 'The agent could not answer.',
          })
        }
        subscriber.complete()
      }
      void pump()
      return () => abort.abort()
    })
  }

  override abortRun(): void {
    this.abortController.abort()
  }

  /** The runtime clones the agent for every request. */
  override clone(): HoopSideAgent {
    const copy = super.clone() as HoopSideAgent
    copy.loadLeague = this.loadLeague
    copy.config = this.config
    copy.abortController = new AbortController()
    return copy
  }

  /**
   * Starts a new session for every run, filled from the messages AG-UI sent
   * along, so any server can answer the next question.
   */
  private async *answer(
    { threadId, messages }: RunAgentInput,
    abortSignal: AbortSignal,
  ): AsyncGenerator<BaseEvent> {
    const conversation = readConversation(messages, AGENT_NAME)
    if (!conversation) return

    const sessionService = new InMemorySessionService()
    const runner = new Runner({
      appName: AGENT_NAME,
      agent: createAgent(this.config, await this.loadLeague()),
      sessionService,
    })
    const session = await sessionService.createSession({
      appName: AGENT_NAME,
      userId: USER,
      sessionId: threadId,
      state: { [SHOWN_KEY]: conversation.shown },
    })
    for (const event of conversation.events) {
      await sessionService.appendEvent({ session, event })
    }

    const translate = createTranslator()
    for await (const event of runner.runAsync({
      userId: USER,
      sessionId: session.id,
      newMessage: { role: 'user', parts: [{ text: conversation.question }] },
      runConfig: {
        streamingMode: StreamingMode.SSE,
        maxLlmCalls: MAX_MODEL_CALLS,
      },
      abortSignal,
    })) {
      if (event.errorCode) {
        if (abortSignal.aborted) break
        throw new Error(`${event.errorCode}: ${event.errorMessage ?? ''}`)
      }
      yield* translate(event)
    }
    yield* translate()
  }
}

/**
 * Turns ADK events into AG-UI ones. ADK streams words as partial events and
 * then repeats the whole text; the repeat only closes the message. Called
 * without an event, it closes whatever is still open.
 */
export function createTranslator() {
  let messageId: string | undefined

  function* close(): Generator<BaseEvent> {
    if (!messageId) return
    yield { type: EventType.TEXT_MESSAGE_END, messageId }
    messageId = undefined
  }

  return function* translate(event?: Event): Generator<BaseEvent> {
    const parts = event?.content?.parts ?? []
    const streamed = messageId !== undefined

    for (const { text, thought } of parts) {
      if (!text || thought || (streamed && !event?.partial)) continue
      if (!messageId) {
        messageId = crypto.randomUUID()
        yield {
          type: EventType.TEXT_MESSAGE_START,
          messageId,
          role: 'assistant',
        }
      }
      yield {
        type: EventType.TEXT_MESSAGE_CONTENT,
        messageId,
        delta: text,
      }
    }
    if (event?.partial) return
    yield* close()

    for (const { functionCall, functionResponse } of parts) {
      if (functionCall) {
        const toolCallId = functionCall.id ?? crypto.randomUUID()
        yield {
          type: EventType.TOOL_CALL_START,
          toolCallId,
          toolCallName: functionCall.name,
        }
        yield {
          type: EventType.TOOL_CALL_ARGS,
          toolCallId,
          delta: JSON.stringify(functionCall.args ?? {}),
        }
        yield { type: EventType.TOOL_CALL_END, toolCallId }
      }
      if (functionResponse) {
        yield {
          type: EventType.TOOL_CALL_RESULT,
          messageId: crypto.randomUUID(),
          toolCallId: functionResponse.id,
          content: JSON.stringify(functionResponse.response ?? {}),
          role: 'tool',
        }
      }
    }
  }
}
