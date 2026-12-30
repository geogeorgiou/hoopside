import { expect, it } from 'vite-plus/test'

import { dayWindow } from '@/features/scores/utils/day-window'

const days = ['2026-11-01', '2026-11-02', '2026-11-04', '2026-11-05']

it.each([
  ['the latest day', 3, [1, 2, 3], 0, undefined],
  ['a day in the middle', 1, [0, 1, 2], undefined, 3],
  ['the first day', 0, [0, 1, 2], undefined, 3],
])('shows three days around %s', (_, at, shown, earlier, later) => {
  expect(dayWindow(days, days[at])).toEqual({
    shown: shown.map((index) => days[index]),
    earlier: earlier === undefined ? undefined : days[earlier],
    later: later === undefined ? undefined : days[later],
  })
})

it('shows every day when there are few', () => {
  const few = days.slice(0, 2)
  expect(dayWindow(few, few[1])).toEqual({ shown: few })
})
