import { expect, it } from 'vite-plus/test'

import { readConversation } from '../../src/history'

it('keeps words, turns tool results into one line, and finds the question', () => {
  const conversation = readConversation(
    [
      { id: '1', role: 'user', content: 'Who leads the East?' },
      { id: '2', role: 'assistant', toolCalls: [] },
      {
        id: '3',
        role: 'tool',
        toolCallId: 'x',
        content: '{"summary":"On screen: Celtics.","a2ui_operations":[]}',
      },
      { id: '4', role: 'assistant', content: 'Ask about any team.' },
      { id: '5', role: 'user', content: ' And the West? ' },
    ],
    'hoopside',
  )
  expect(conversation?.question).toBe('And the West?')
  expect(conversation?.shown).toEqual(['On screen: Celtics.'])
  expect(
    conversation?.events.map(({ author, content }) => [
      author,
      content?.parts?.[0].text,
    ]),
  ).toEqual([
    ['user', 'Who leads the East?'],
    ['hoopside', 'Ask about any team.'],
  ])
})

it('has nothing to answer without a question', () => {
  expect(readConversation([], 'hoopside')).toBeUndefined()
})
