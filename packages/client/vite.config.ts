import { existsSync } from 'node:fs'

import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { defineConfig } from 'vite-plus'

const testing = Boolean(process.env.VITEST)

if (!testing && existsSync('.env')) process.loadEnvFile('.env')

process.env.COPILOTKIT_TELEMETRY_DISABLED ??= 'true'

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    /**
     * CopilotKit's React package imports a stylesheet, which Node can't load by
     * itself when `vp dev` renders on the server. Zod is here for the build:
     * Google ADK needs Zod 4 and CopilotKit Zod 3, and only a bundled copy keeps
     * each with its own.
     */
    noExternal: [
      '@copilotkit/react-core',
      '@copilotkit/a2ui-renderer',
      /^zod(\/|$)/,
    ],
  },
  plugins: testing
    ? [viteReact()]
    : [tailwindcss(), tanstackStart(), nitro(), viteReact()],
  test: {
    environment: 'jsdom',
    include: ['test/unit/**/*.test.{ts,tsx}'],
    setupFiles: ['./test/setup.ts'],
  },
})
