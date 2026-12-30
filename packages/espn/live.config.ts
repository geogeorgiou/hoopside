import { defineConfig } from 'vite-plus'

/** Asks the real ESPN, so it only runs by hand: `pnpm check:espn`. */
export default defineConfig({
  test: { include: ['test/live/**/*.live.ts'], testTimeout: 30_000 },
})
