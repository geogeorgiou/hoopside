import type { ActivityMessage, Message } from '@ag-ui/client'

/** What an answer is made of, in order. Tool traffic stays behind it. */
export type AnswerPart =
  | { kind: 'text'; id: string; text: string }
  | { kind: 'surface'; id: string; message: ActivityMessage }

/** One question and everything the agent answered with. */
export interface Turn {
  id: string
  question: string
  parts: AnswerPart[]
}

function partOf(
  message: Message,
  surfaceActivity: string,
): AnswerPart | undefined {
  const { id } = message
  if (message.role === 'activity') {
    return message.activityType === surfaceActivity
      ? { kind: 'surface', id, message }
      : undefined
  }
  return message.role === 'assistant' && message.content
    ? { kind: 'text', id, text: message.content }
    : undefined
}

/** Splits the conversation into turns, oldest first. */
export function turnsIn(
  messages: readonly Message[],
  surfaceActivity: string,
): Turn[] {
  const turns: Turn[] = []
  for (const message of messages) {
    if (message.role === 'user') {
      const { id, content } = message
      const question = typeof content === 'string' ? content : ''
      turns.push({ id, question, parts: [] })
      continue
    }
    const part = partOf(message, surfaceActivity)
    if (part) turns.at(-1)?.parts.push(part)
  }
  return turns
}
