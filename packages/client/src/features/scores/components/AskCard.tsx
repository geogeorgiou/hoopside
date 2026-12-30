import { Card, CardTitle } from '@/components/ui/card'
import { QuestionForm } from '@/features/agent/components/QuestionForm'
import { QuestionLink } from '@/features/agent/components/QuestionLink'
import { quickQuestions } from '@/features/agent/utils/questions'
import { useLeague } from '@/features/league/hooks/use-league'

export function AskCard() {
  const league = useLeague()
  return (
    <Card>
      <CardTitle>Ask the agent</CardTitle>
      <QuestionForm placeholder="Ask a question" />
      <div className="flex flex-col items-start">
        {quickQuestions(league).map((question) => (
          <QuestionLink key={question} question={question} />
        ))}
      </div>
    </Card>
  )
}
