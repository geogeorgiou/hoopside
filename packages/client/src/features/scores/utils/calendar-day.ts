/** "2026-12-29" → midnight on that day where the fan is, as a calendar wants. */
export function toCalendar(day: string): Date {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

function two(value: number): string {
  return String(value).padStart(2, '0')
}

/** The way back: the day a calendar shows, whatever the fan's time zone. */
export function fromCalendar(date: Date): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}
