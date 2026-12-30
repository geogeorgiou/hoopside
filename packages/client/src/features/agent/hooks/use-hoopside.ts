import type { AbstractAgent, Message } from '@ag-ui/client'
import { createContext, use } from 'react'

interface HoopSide {
  agent: AbstractAgent
  messages: readonly Message[]
  /** True from the moment a question is asked until its answer is complete. */
  busy: boolean
  /** The last run ended in an error. */
  failed: boolean
  /** Goes to the Agent screen and asks. Ignored while an answer is coming. */
  ask: (question: string) => void
  retry: () => void
  stop: () => void
  /**
   * Forgets every turn and starts a new thread, as a refresh would. Ignored
   * while an answer is coming.
   */
  clear: () => void
}

export const HoopSideContext = createContext<HoopSide | null>(null)

/** The live connection to the agent, from any screen. */
export function useHoopSide(): HoopSide {
  const hoopside = use(HoopSideContext)
  if (!hoopside) throw new Error('useHoopSide needs an AgentProvider above it')
  return hoopside
}
