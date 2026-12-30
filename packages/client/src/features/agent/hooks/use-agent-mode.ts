import { useEffect, useState } from 'react'
import { z } from 'zod'

const statusSchema = z.object({ mode: z.enum(['gemini', 'demo']) })

/** Who answers: Gemini, or the scripted demo model. */
export type AgentMode = z.infer<typeof statusSchema>['mode']

/** Asks the server which model the agent runs on; undefined until it answers. */
export function useAgentMode(): AgentMode | undefined {
  const [mode, setMode] = useState<AgentMode>()

  useEffect(() => {
    const abort = new AbortController()
    const load = async () => {
      try {
        const response = await fetch('/api/status', { signal: abort.signal })
        setMode(statusSchema.parse(await response.json()).mode)
      } catch {}
    }
    void load()
    return () => abort.abort()
  }, [])

  return mode
}
