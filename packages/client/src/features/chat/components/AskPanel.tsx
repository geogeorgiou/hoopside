import { Trash2 } from 'lucide-react'
import { useRef } from 'react'

import { Button } from '@/components/ui/button'
import { QuestionForm } from '@/features/agent/components/QuestionForm'
import { QuestionLink } from '@/features/agent/components/QuestionLink'
import { useHoopSide } from '@/features/agent/hooks/use-hoopside'
import { quickQuestions } from '@/features/agent/utils/questions'
import { useLeague } from '@/features/league/hooks/use-league'

export function AskPanel() {
  const { busy, clear, messages, stop } = useHoopSide()
  const panel = useRef<HTMLElement>(null)
  const league = useLeague()
  return (
    <section
      ref={panel}
      aria-label="Ask the agent"
      className="flex flex-col gap-4.5 rounded-card bg-court p-[clamp(20px,3vw,32px)]"
    >
      <h1 className="display text-[clamp(34px,3.8vw,48px)] leading-[1.04] uppercase">
        Ask about teams, players and games
      </h1>
      <QuestionForm size="lg" placeholder="Ask about a team, player or game" />
      <div className="flex min-h-11 flex-wrap gap-x-6">
        {busy ? (
          <Button variant="link" onClick={stop}>
            Stop answering
          </Button>
        ) : (
          quickQuestions(league).map((question) => (
            <QuestionLink key={question} question={question} />
          ))
        )}
        {!busy && messages.length > 0 ? (
          <Button
            variant="link"
            className="ml-auto"
            onClick={() => {
              clear()
              panel.current?.querySelector('input')?.focus()
            }}
          >
            <Trash2 aria-hidden className="size-4" />
            Clear conversation
          </Button>
        ) : null}
      </div>
    </section>
  )
}
