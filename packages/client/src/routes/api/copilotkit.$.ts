import { createFileRoute } from '@tanstack/react-router'

const handle = async ({ request }: { request: Request }) => {
  const { handleCopilotRequest } = await import('@/server/runtime')
  return handleCopilotRequest(request)
}

export const Route = createFileRoute('/api/copilotkit/$')({
  server: {
    handlers: { GET: handle, POST: handle, PATCH: handle, DELETE: handle },
  },
})
