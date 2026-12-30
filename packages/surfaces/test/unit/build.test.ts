import { expect, it } from 'vite-plus/test'

import {
  CATALOG_ID,
  action,
  bind,
  component,
  each,
  surface,
  surfaceActionSchema,
} from '../../src'

it('builds the three A2UI operations, on our catalog', () => {
  const operations = surface(
    'one',
    [
      component('root', 'BarList', { children: each('/rows', 'row') }),
      component('row', 'Bar', {
        teamId: bind('teamId'),
        name: bind('name'),
        value: bind('value'),
        share: bind('share'),
        lead: false,
      }),
    ],
    { rows: [] },
  )
  expect(operations).toMatchObject([
    { createSurface: { surfaceId: 'one', catalogId: CATALOG_ID } },
    { updateComponents: { components: [{ id: 'root' }, { id: 'row' }] } },
    { updateDataModel: { value: { rows: [] } } },
  ])
})

it('keeps to actions the client can settle', () => {
  const { event } = action('ask', { question: 'Who leads the East?' })
  expect(surfaceActionSchema.safeParse(event).success).toBe(true)
  expect(
    surfaceActionSchema.safeParse({ name: 'delete', context: {} }).success,
  ).toBe(false)
})
