import { createFileRoute } from '@tanstack/react-router'

import { scoresSearchSchema } from '@/features/scores/constants'
import { ScoresPage } from '@/features/scores/pages/ScoresPage'

export const Route = createFileRoute('/')({
  validateSearch: scoresSearchSchema,
  component: ScoresPage,
})
