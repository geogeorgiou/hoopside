import type { AbstractAgent } from '@ag-ui/client'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { SurfaceMessage } from '@/features/surfaces/components/SurfaceMessage'

import type { Turn } from '../utils/turns'

interface TurnCardProps {
  turn: Turn
  agent: AbstractAgent
  /** The agent is still working on this one. */
  pending: boolean
  failed: boolean
  onRetry: () => void
}

/** A question and its answer: surfaces first, the agent's words under them. */
export function TurnCard({
  turn,
  agent,
  pending,
  failed,
  onRetry,
}: TurnCardProps) {
  const { question, parts } = turn
  const wordsOnly = parts.every(({ kind }) => kind === 'text')

  return (
    <article
      aria-busy={pending}
      className="flex flex-col gap-4.5 rounded-card bg-card p-[clamp(18px,2.6vw,28px)]"
    >
      <p className="-mb-3 wrap-anywhere text-muted-foreground">{question}</p>
      {parts.map((part) =>
        part.kind === 'surface' ? (
          <SurfaceMessage key={part.id} message={part.message} agent={agent} />
        ) : (
          <p
            key={part.id}
            className={
              wordsOnly
                ? 'text-lg leading-normal whitespace-pre-wrap'
                : 'border-t border-border pt-4 whitespace-pre-wrap'
            }
          >
            {part.text}
          </p>
        ),
      )}
      {pending && parts.length === 0 ? <Working /> : null}
      {failed ? (
        <div role="alert" className="flex flex-wrap items-center gap-x-4">
          <p>The agent couldn’t answer this time.</p>
          <Button variant="link" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : null}
    </article>
  )
}

/** Holds the answer's place while the agent looks things up. */
function Working() {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Looking that up</span>
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="mt-3 h-28" />
    </div>
  )
}
