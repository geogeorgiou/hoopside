import { createFileRoute } from '@tanstack/react-router'

import { AgentPage } from '@/features/chat/pages/AgentPage'

export const Route = createFileRoute('/agent')({
  head: () => ({ meta: [{ title: 'Agent | HoopSide' }] }),
  component: AgentPage,
})
