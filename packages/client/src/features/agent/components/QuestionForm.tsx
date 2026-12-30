import { cn } from 'cn'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { MAX_QUESTION } from '../constants'
import { useHoopSide } from '../hooks/use-hoopside'

interface QuestionFormProps {
  placeholder: string
  size?: 'default' | 'lg'
}

/** Where a fan types a question, on either screen. */
export function QuestionForm({
  placeholder,
  size = 'default',
}: QuestionFormProps) {
  const { ask, busy } = useHoopSide()
  const [question, setQuestion] = useState('')

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (busy || !question.trim()) return
        ask(question)
        setQuestion('')
      }}
      className="flex rounded-full bg-input p-1"
    >
      <Input
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        maxLength={MAX_QUESTION}
        aria-label="Your question"
        placeholder={placeholder}
        autoComplete="off"
        className={cn(size === 'lg' && 'min-h-12 text-lg')}
      />
      <Button type="submit" size={size} disabled={busy}>
        Ask
      </Button>
    </form>
  )
}
