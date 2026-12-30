const SIZE = 3

interface DayWindow {
  /** The days that get a tab. */
  shown: string[]
  /** The nearest days without one, on either side. */
  earlier?: string
  later?: string
}

/** The tabs around a day, from all the days with games, oldest first. */
export function dayWindow(dates: readonly string[], date: string): DayWindow {
  const first = Math.max(
    0,
    Math.min(dates.indexOf(date) - 1, dates.length - SIZE),
  )
  return {
    shown: dates.slice(first, first + SIZE),
    earlier: first > 0 ? dates[first - 1] : undefined,
    later: dates[first + SIZE],
  }
}
