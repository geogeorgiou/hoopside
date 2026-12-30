const TIME_ZONE = 'America/New_York'

/** By then every game of the night before is over, on the West Coast too. */
const DAY_STARTS_AT = 5

/** October. */
const SEASON_STARTS_IN = 10

const CLOCK = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
})

/** "2027-01-01" → "2026-12-31". */
export function dayBefore(day: string): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

/** The months of a season up to a day, October first: "2026-10", "2026-11". */
export function seasonMonths(day: string): string[] {
  const [year, month] = day.split('-').map(Number)
  const played = (month - SEASON_STARTS_IN + 12) % 12
  return Array.from({ length: played + 1 }, (_, index) =>
    new Date(Date.UTC(year, month - 1 - played + index))
      .toISOString()
      .slice(0, 7),
  )
}

/** The league's day at a moment. It turns at 5am in New York, not midnight. */
export function leagueDay(now: Date): string {
  const parts = new Map(
    CLOCK.formatToParts(now).map(({ type, value }) => [type, value]),
  )
  const date = `${parts.get('year')}-${parts.get('month')}-${parts.get('day')}`
  return Number(parts.get('hour')) < DAY_STARTS_AT ? dayBefore(date) : date
}
