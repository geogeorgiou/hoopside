import { expect, it } from 'vite-plus/test'

import { dayBefore, leagueDay } from '../../src/day'

it.each([
  ['a minute before 5am in winter', '2026-12-30T09:59:00Z', '2026-12-29'],
  ['5am in winter', '2026-12-30T10:00:00Z', '2026-12-30'],
  ['a minute before 5am in summer', '2027-06-10T08:59:00Z', '2027-06-09'],
  ['5am in summer', '2027-06-10T09:00:00Z', '2027-06-10'],
  ['midnight in New York', '2027-01-01T05:00:00Z', '2026-12-31'],
  [
    'the evening, already tomorrow in UTC',
    '2026-12-31T02:00:00Z',
    '2026-12-30',
  ],
  ['5am after the clocks go forward', '2027-03-14T09:00:00Z', '2027-03-14'],
])('%s', (_, moment, day) => {
  expect(leagueDay(new Date(moment))).toBe(day)
})

it('steps back over months and years', () => {
  expect(dayBefore('2027-01-01')).toBe('2026-12-31')
  expect(dayBefore('2027-03-01')).toBe('2027-02-28')
})
