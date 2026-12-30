import type { Message } from '@ag-ui/client'
import { expect, it } from 'vite-plus/test'

import { turnsIn } from '@/features/chat/utils/turns'

const messages: Message[] = [
  { id: 'q1', role: 'user', content: 'Who leads the East?' },
  { id: 'call', role: 'assistant', toolCalls: [] },
  { id: 'result', role: 'tool', toolCallId: 'c', content: '{}' },
  { id: 's1', role: 'activity', activityType: 'surface', content: {} },
  { id: 'x', role: 'activity', activityType: 'other', content: {} },
  { id: 'a1', role: 'assistant', content: 'Ask about any team.' },
  { id: 'q2', role: 'user', content: 'And the West?' },
]

it('keeps words and surfaces per question, and leaves tool traffic out', () => {
  const [first, second, ...rest] = turnsIn(messages, 'surface')
  expect(rest).toEqual([])
  expect(first.question).toBe('Who leads the East?')
  expect(first.parts.map(({ kind, id }) => [kind, id])).toEqual([
    ['surface', 's1'],
    ['text', 'a1'],
  ])
  expect(second.parts).toEqual([])
})
