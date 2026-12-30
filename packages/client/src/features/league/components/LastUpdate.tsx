import { fullDate } from '@hoopside/league'
import { useSyncExternalStore } from 'react'

import { useLeague } from '../hooks/use-league'

function moment(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
    timeZoneName: timeZone ? 'short' : undefined,
  }).format(new Date(iso))
}

const never = () => () => undefined

/**
 * How old the league is, on the fan's own clock. The server doesn't know their
 * time zone, so the page arrives in UTC and changes once it runs.
 */
export function LastUpdate() {
  const { origin } = useLeague()
  const updated = useSyncExternalStore(
    never,
    () => origin.kind === 'live' && moment(origin.updatedAt),
    () => origin.kind === 'live' && moment(origin.updatedAt, 'UTC'),
  )
  if (origin.kind === 'saved') {
    return <>Saved copy from {fullDate(origin.savedOn)}</>
  }
  return (
    <>
      Last update <time dateTime={origin.updatedAt}>{updated}</time>
    </>
  )
}
