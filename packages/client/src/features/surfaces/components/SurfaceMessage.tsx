import type { AbstractAgent, ActivityMessage } from '@ag-ui/client'
import { createA2UIMessageRenderer } from '@copilotkit/react-core/v2'
import { surfaceActionSchema } from '@hoopside/surfaces'
import type { SurfaceAction } from '@hoopside/surfaces'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useRef } from 'react'

import { useHoopSide } from '@/features/agent/hooks/use-hoopside'

import { catalog } from '../catalog'

/** The activity type CopilotKit's A2UI middleware gives a surface. */
export const SURFACE_ACTIVITY = 'a2ui-surface'

interface SurfaceMessageProps {
  message: ActivityMessage
  agent: AbstractAgent
}

/** Draws one A2UI surface and settles its actions, all in the browser. */
export function SurfaceMessage({ message, agent }: SurfaceMessageProps) {
  const { ask } = useHoopSide()
  const navigate = useNavigate()

  const settle = ({ name, context }: SurfaceAction) => {
    if (name === 'ask') ask(context.question)
    else void navigate({ to: '/', search: { game: context.gameId } })
  }
  const latestSettle = useRef(settle)
  useEffect(() => {
    latestSettle.current = settle
  })

  const { render: Surface } = useMemo(
    () =>
      createA2UIMessageRenderer({
        theme: {},
        catalog,
        onAction: (action) => {
          const known = surfaceActionSchema.safeParse(action)
          if (known.success) latestSettle.current(known.data)
          return null
        },
      }),
    [],
  )

  return (
    <div className="surface-host fade-in">
      <Surface
        activityType={SURFACE_ACTIVITY}
        content={message.content}
        message={message}
        agent={agent}
      />
    </div>
  )
}
