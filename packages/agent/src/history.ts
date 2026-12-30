import type { Message } from '@ag-ui/client'
import { createEvent } from '@google/adk'
import type { Event } from '@google/adk'

/** How much of a long conversation the model still hears. */
const RECENT_MESSAGES = 24

export interface Conversation {
  /** What the fan has just asked. */
  question: string
  /** Everything said before it, as ADK events. */
  events: Event[]
  /** What earlier surfaces showed, one line each. */
  shown: string[]
}

function textOf(message: Message): string {
  if (message.role !== 'user' && message.role !== 'assistant') return ''
  if (typeof message.content === 'string') return message.content.trim()
  return (message.content ?? [])
    .map((part) => (part.type === 'text' ? part.text : ''))
    .join('')
    .trim()
}

/** The summary inside a tool result; its A2UI operations are not for reading. */
function summaryOf(message: Message): string | undefined {
  if (message.role !== 'tool' || typeof message.content !== 'string') {
    return undefined
  }
  try {
    const { summary } = JSON.parse(message.content) as { summary?: unknown }
    return typeof summary === 'string' ? summary : undefined
  } catch {
    return undefined
  }
}

/**
 * Turns the messages AG-UI sends with every run into what ADK needs to pick
 * the conversation up, so no server has to remember it. Undefined when the fan
 * hasn't asked anything new.
 */
export function readConversation(
  messages: readonly Message[],
  agentName: string,
): Conversation | undefined {
  const recent = messages.slice(-RECENT_MESSAGES)
  const last = recent.findLastIndex(({ role }) => role === 'user')
  const question = last >= 0 ? textOf(recent[last]) : ''
  if (!question) return undefined

  const earlier = recent.slice(0, last)
  return {
    question,
    events: earlier.flatMap((message) => {
      const text = textOf(message)
      if (!text) return []
      const byFan = message.role === 'user'
      return createEvent({
        author: byFan ? 'user' : agentName,
        content: { role: byFan ? 'user' : 'model', parts: [{ text }] },
      })
    }),
    shown: earlier.flatMap((message) => summaryOf(message) ?? []),
  }
}
