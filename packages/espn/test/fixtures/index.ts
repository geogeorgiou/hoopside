import { readFileSync, readdirSync } from 'node:fs'

import type { Request } from '../../src/fetch-league'

/** 10am in New York on December 30, when these responses were recorded. */
export const RECORDED_AT = new Date('2026-12-30T15:00:00Z')

export type Json = Record<string, unknown>

/** One recorded response, cut down to the fields around those we read. */
export function recorded(name: string): Json {
  return JSON.parse(
    readFileSync(new URL(`./${name}.json`, import.meta.url), 'utf8'),
  ) as Json
}

const DIRECTORY = new URL('.', import.meta.url)

/** Every recorded day of a month, the way ESPN answers for all of it. */
function recordedMonth(name: string): Json {
  const days = readdirSync(DIRECTORY)
    .filter((file) => file.startsWith(name))
    .map((file) => recorded(file.replace('.json', '')))
  return { events: days.flatMap(({ events }) => events as Json[]) }
}

function nameOf(url: string): string {
  const { pathname, searchParams } = new URL(url)
  const kind = pathname.split('/').at(-1) ?? ''
  if (kind === 'scoreboard') return `scoreboard-${searchParams.get('dates')}`
  if (kind === 'summary') return `summary-${searchParams.get('event')}`
  if (kind === 'byteam') return 'team-averages'
  return kind === 'byathlete' ? 'averages' : kind
}

/**
 * ESPN played back from the recordings. `changes` replaces responses by name;
 * a month nobody recorded has no games.
 */
export function playback(changes: Record<string, Json | number> = {}) {
  const urls: string[] = []
  const request: Request = (url) => {
    urls.push(url)
    const name = nameOf(url)
    const change = changes[name]
    if (typeof change === 'number') {
      return Promise.resolve(new Response('', { status: change }))
    }
    if (change) return Promise.resolve(Response.json(change))
    const answer = name.startsWith('scoreboard')
      ? recordedMonth(name)
      : recorded(name)
    return Promise.resolve(Response.json(answer))
  }
  return { request, urls }
}
