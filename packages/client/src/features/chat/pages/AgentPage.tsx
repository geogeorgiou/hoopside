import { useEffect, useRef } from 'react'

import { Card, CardTitle } from '@/components/ui/card'
import { QuestionLink } from '@/features/agent/components/QuestionLink'
import { useHoopSide } from '@/features/agent/hooks/use-hoopside'
import { useLeague } from '@/features/league/hooks/use-league'
import { SURFACE_ACTIVITY } from '@/features/surfaces/components/SurfaceMessage'

import { AskPanel } from '../components/AskPanel'
import { KnowledgeCard } from '../components/KnowledgeCard'
import { TurnCard } from '../components/TurnCard'
import { questionGroups } from '../utils/question-groups'
import { turnsIn } from '../utils/turns'

export function AgentPage() {
  const { agent, messages, busy, failed, retry } = useHoopSide()
  const league = useLeague()
  const turns = turnsIn(messages, SURFACE_ACTIVITY)
  const latest = turns.at(-1)
  const answers = useRef<HTMLDivElement>(null)
  const asked = busy ? latest?.id : undefined

  useEffect(() => {
    const card = answers.current?.firstElementChild
    if (!asked || !card) return
    if (card.getBoundingClientRect().top > window.innerHeight / 2) {
      card.scrollIntoView()
    }
  }, [asked])

  return (
    <>
      <div className="flex min-w-0 flex-col gap-6">
        <AskPanel />
        <div
          ref={answers}
          role="log"
          aria-label="Answers"
          className="flex flex-col gap-5 empty:hidden"
        >
          {turns.toReversed().map((turn) => (
            <TurnCard
              key={turn.id}
              turn={turn}
              agent={agent}
              pending={turn === latest && busy}
              failed={turn === latest && failed && !busy}
              onRetry={retry}
            />
          ))}
        </div>
      </div>
      <aside className="flex min-w-0 flex-col gap-5">
        {questionGroups(league).map(({ title, questions }) => (
          <Card key={title} className="gap-1.5">
            <CardTitle>{title}</CardTitle>
            <div className="flex flex-col items-start">
              {questions.map((question) => (
                <QuestionLink key={question} question={question} />
              ))}
            </div>
          </Card>
        ))}
        <KnowledgeCard />
      </aside>
    </>
  )
}
