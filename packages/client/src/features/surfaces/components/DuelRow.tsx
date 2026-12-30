import { cn } from 'cn'

interface DuelRowProps {
  label: string
  left: string
  right: string
  /** Lengths against the larger of the two, 0 to 100. */
  leftShare: number
  rightShare: number
}

/** One stat, with a bar growing out from the middle on each side. */
export function DuelRow({
  label,
  left,
  right,
  leftShare,
  rightShare,
}: DuelRowProps) {
  return (
    <div className="grid grid-cols-[44px_minmax(0,1fr)_112px_minmax(0,1fr)_44px] items-center gap-2 border-t border-border py-2 tabular-nums">
      <b>{left}</b>
      <Bar share={leftShare} lead={leftShare >= rightShare} toLeft />
      <span className="text-center text-[0.9375rem]">{label}</span>
      <Bar share={rightShare} lead={rightShare >= leftShare} />
      <b className="text-right">{right}</b>
    </div>
  )
}

interface BarProps {
  share: number
  lead: boolean
  toLeft?: boolean
}

function Bar({ share, lead, toLeft = false }: BarProps) {
  return (
    <span aria-hidden className={cn('flex', toLeft && 'justify-end')}>
      <span
        className={cn('h-3', lead ? 'bg-primary' : 'bg-bar')}
        style={{ width: `${share}%` }}
      />
    </span>
  )
}
