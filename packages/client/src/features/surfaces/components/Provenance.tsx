import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'

interface ProvenanceProps {
  source: string
  steps: string[]
}

/** Where the numbers come from, and what the agent did with them. */
export function Provenance({ source, steps }: ProvenanceProps) {
  return (
    <Collapsible className="text-[0.9375rem]">
      <p className="text-muted-foreground">{source}</p>
      <CollapsibleTrigger asChild>
        <Button variant="link" className="text-base">
          How this was built
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="flex list-decimal flex-col gap-1 pl-5">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  )
}
