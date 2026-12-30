/** "2026-12-29" is a day, not a moment: read and written in UTC throughout. */
function format(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-US', {
    ...options,
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`))
}

/** "2026-12-29" → "Tuesday". */
export function weekday(date: string): string {
  return format(date, { weekday: 'long' })
}

/** "2026-12-29" → "Tue". */
export function shortWeekday(date: string): string {
  return format(date, { weekday: 'short' })
}

/** "2026-12-29" → "Dec 29". */
export function shortDate(date: string): string {
  return format(date, { month: 'short', day: 'numeric' })
}

/** "2026-12-29" → "Dec 29, 2026". */
export function fullDate(date: string): string {
  return format(date, { month: 'short', day: 'numeric', year: 'numeric' })
}

/** "from December 27 to 29", "from December 30 to January 1" or "on January 1". */
export function daysBetween(first: string, last: string): string {
  const long = (date: string) => format(date, { month: 'long', day: 'numeric' })
  if (first === last) return `on ${long(first)}`
  const sameMonth = first.slice(0, 7) === last.slice(0, 7)
  return `from ${long(first)} to ${sameMonth ? format(last, { day: 'numeric' }) : long(last)}`
}

/** 1 → "1 rebound", 2 → "2 rebounds". */
export function counted(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

/** "Darius Acuff Jr." → "Acuff". One-word names stay as they are. */
export function lastName(name: string): string {
  const [first, ...rest] = name
    .replace(/ (Jr\.|Sr\.|II|III|IV)$/, '')
    .split(' ')
  return rest.length > 0 ? rest.join(' ') : first
}

/** 28 → "28.0", the way averages are printed. */
export function average(value: number): string {
  return value.toFixed(1)
}

/** Lower case without accents or punctuation, for matching typed names. */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036F]/g, '')
    .toLowerCase()
    .replaceAll(/['’]s\b/g, '')
    .replaceAll(/[^a-z0-9 -]/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
}
