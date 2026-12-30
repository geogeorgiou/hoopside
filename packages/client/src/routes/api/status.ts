import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/status')({
  server: {
    handlers: {
      GET: async () => {
        const { agentStatus } = await import('@/server/status')
        return Response.json(agentStatus())
      },
    },
  },
})
