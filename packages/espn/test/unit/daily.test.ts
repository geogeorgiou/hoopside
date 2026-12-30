import { savedLeague } from '@hoopside/league'
import type { League } from '@hoopside/league'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { createDailyLeague } from '../../src'

const saved = savedLeague()

const loadedAt = (now: Date): League => ({
  ...saved,
  origin: { kind: 'live', source: 'ESPN', updatedAt: now.toISOString() },
})

/** A cache on a clock the test sets. */
function setUp() {
  let now = new Date('2026-12-30T15:00:00Z')
  const load = vi.fn((at: Date) => Promise.resolve(loadedAt(at)))
  const league = createDailyLeague({
    load,
    fallback: () => saved,
    now: () => now,
  })
  return {
    load,
    league,
    at: (moment: string) => {
      now = new Date(moment)
    },
  }
}

const failure = () => Promise.reject(new Error('ESPN is down'))

describe('createDailyLeague', () => {
  const log = vi.spyOn(console, 'error')
  beforeEach(() => {
    log.mockImplementation(() => undefined)
  })
  afterEach(() => {
    log.mockReset()
  })

  it('loads nothing until somebody asks', () => {
    expect(setUp().load).not.toHaveBeenCalled()
  })

  it('loads once a day, and again from 5am in New York', async () => {
    const { load, league, at } = setUp()
    const first = await league()
    at('2026-12-31T09:59:00Z')
    expect(await league()).toBe(first)
    expect(load).toHaveBeenCalledTimes(1)
    at('2026-12-31T10:00:00Z')
    expect(await league()).not.toBe(first)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('shares one load among everyone who asks meanwhile', async () => {
    const { load, league } = setUp()
    const all = await Promise.all([league(), league(), league()])
    expect(new Set(all).size).toBe(1)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('falls back to the saved copy, and tries again after five minutes', async () => {
    const { load, league, at } = setUp()
    load.mockImplementationOnce(failure)
    expect(await league()).toBe(saved)
    at('2026-12-30T15:04:59Z')
    expect(await league()).toBe(saved)
    expect(load).toHaveBeenCalledTimes(1)
    at('2026-12-30T15:05:00Z')
    expect((await league()).origin.kind).toBe('live')
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('keeps yesterday’s league when today’s fails', async () => {
    const { load, league, at } = setUp()
    const yesterday = await league()
    load.mockImplementationOnce(failure)
    at('2026-12-31T15:00:00Z')
    expect(await league()).toBe(yesterday)
    at('2026-12-31T15:05:00Z')
    expect(await league()).not.toBe(yesterday)
  })

  it('does not leave a failed load in the way of the next', async () => {
    const { load, league, at } = setUp()
    load.mockImplementation(failure)
    expect(await Promise.all([league(), league()])).toEqual([saved, saved])
    at('2026-12-30T15:10:00Z')
    await league()
    expect(load).toHaveBeenCalledTimes(2)
  })
})
