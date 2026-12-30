import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'

import { useHoopSide } from '../hooks/use-hoopside'

interface QuestionLinkProps {
  question: string
  /** What the button says, when that isn't the question itself. */
  children?: ReactNode
  /** For screen readers, when `children` alone is ambiguous. */
  label?: string
  variant?: 'link' | 'outline' | 'default'
}

/** A question that is asked with one press. */
export function QuestionLink({
  question,
  children = question,
  label,
  variant = 'link',
}: QuestionLinkProps) {
  const { ask, busy } = useHoopSide()
  return (
    <Button
      variant={variant}
      aria-label={label}
      disabled={busy}
      onClick={() => ask(question)}
    >
      {children}
    </Button>
  )
}
