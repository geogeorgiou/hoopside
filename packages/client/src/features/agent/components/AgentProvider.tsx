import { randomUUID } from '@ag-ui/client'
import {
  CopilotKitProvider,
  useAgent,
  useCopilotKit,
} from '@copilotkit/react-core/v2'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

import { AGENT_ID, MAX_QUESTION, RUNTIME_PATH } from '../constants'
import { HoopSideContext } from '../hooks/use-hoopside'

const A2UI = { includeSchema: false }

/**
 * Connects the app to the agent. It wraps every screen, so the conversation
 * survives a switch between them.
 */
export function AgentProvider({ children }: { children: ReactNode }) {
  return (
    <CopilotKitProvider
      runtimeUrl={RUNTIME_PATH}
      agentId={AGENT_ID}
      a2ui={A2UI}
      enableInspector={false}
    >
      <HoopSideProvider>{children}</HoopSideProvider>
    </CopilotKitProvider>
  )
}

/** The app's one subscription to the agent, shared through context. */
function HoopSideProvider({ children }: { children: ReactNode }) {
  const { agent, isReady } = useAgent({ agentId: AGENT_ID })
  const { copilotkit } = useCopilotKit()
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)
  const [waiting, setWaiting] = useState<string>()

  useEffect(() => {
    const { unsubscribe } = agent.subscribe({
      onRunInitialized: () => setFailed(false),
      onRunFailed: () => setFailed(true),
      onRunErrorEvent: () => setFailed(true),
    })
    return unsubscribe
  }, [agent])

  useEffect(() => {
    if (!isReady || !waiting) return
    setWaiting(undefined)
    agent.addMessage({
      id: randomUUID(),
      role: 'user',
      content: waiting,
    })
    void copilotkit.runAgent({ agent })
  }, [agent, copilotkit, isReady, waiting])

  const busy = agent.isRunning || waiting !== undefined

  /**
   * A new object on every render, on purpose: this only renders when the agent
   * reports a change, and the agent may have edited its messages in place.
   */
  const value = {
    agent,
    messages: agent.messages,
    busy,
    failed,
    ask: (question: string) => {
      const text = question.trim().slice(0, MAX_QUESTION)
      if (!text || busy) return
      setWaiting(text)
      void navigate({ to: '/agent', resetScroll: false })
      window.scrollTo({ top: 0 })
    },
    retry: () => void copilotkit.runAgent({ agent }),
    stop: () => copilotkit.stopAgent({ agent }),
    clear: () => {
      if (busy) return
      agent.threadId = randomUUID()
      agent.setMessages([])
      setFailed(false)
    },
  }
  return <HoopSideContext value={value}>{children}</HoopSideContext>
}
