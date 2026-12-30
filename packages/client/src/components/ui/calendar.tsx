import { cn } from 'cn'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ComponentProps } from 'react'
import { DayPicker } from 'react-day-picker'

const STEP =
  'inline-flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-disabled:pointer-events-none aria-disabled:opacity-30'

/** One month of days. A day that can't be picked is dimmed. */
export function Calendar({
  classNames,
  ...props
}: ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      data-slot="calendar"
      classNames={{
        months: 'relative',
        month: 'flex flex-col gap-2',
        nav: 'absolute inset-x-0 top-0 flex justify-between',
        button_previous: STEP,
        button_next: STEP,
        month_caption: 'flex h-10 items-center justify-center',
        caption_label: 'display text-xl',
        month_grid: 'border-collapse',
        weekday: 'size-10 text-sm font-medium text-muted-foreground',
        day: 'group size-10 p-0 text-center',
        day_button: cn(
          'size-10 rounded-full font-bold transition-colors hover:bg-accent',
          'disabled:pointer-events-none disabled:font-normal disabled:text-muted-foreground disabled:opacity-40',
          'group-data-[selected=true]:bg-primary group-data-[selected=true]:text-primary-foreground',
        ),
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === 'left' ? (
            <ChevronLeft aria-hidden className="size-5" />
          ) : (
            <ChevronRight aria-hidden className="size-5" />
          ),
      }}
      {...props}
    />
  )
}
