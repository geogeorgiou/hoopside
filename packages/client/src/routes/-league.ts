import { createServerFn } from '@tanstack/react-start'

/** The league, read on the server. The browser only ever gets the result. */
export const getLeague = createServerFn({ method: 'GET' }).handler(async () => {
  const { loadLeague } = await import('@/server/league')
  return loadLeague()
})
