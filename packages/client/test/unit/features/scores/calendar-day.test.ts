import { expect, it } from 'vite-plus/test'

import { fromCalendar, toCalendar } from '@/features/scores/utils/calendar-day'

it.each(['2026-10-20', '2026-11-01', '2027-01-01', '2027-03-14'])(
  'keeps %s the same day on the fan’s own clock',
  (day) => {
    const date = toCalendar(day)
    expect([date.getHours(), date.getDate()]).toEqual([
      0,
      Number(day.slice(-2)),
    ])
    expect(fromCalendar(date)).toBe(day)
  },
)
