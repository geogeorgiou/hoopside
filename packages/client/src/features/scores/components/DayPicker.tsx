import { gameDates, shortDate, shortWeekday } from '@hoopside/league'
import { Link, useNavigate } from '@tanstack/react-router'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { tabClasses } from '@/components/ui/tabs'
import { useLeague } from '@/features/league/hooks/use-league'

import { fromCalendar, toCalendar } from '../utils/calendar-day'
import { dayWindow } from '../utils/day-window'

/** Tabs for the days around this one, and a calendar of every day with games. */
export function DayPicker({ date }: { date: string }) {
  const dates = gameDates(useLeague())
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const { shown, earlier, later } = dayWindow(dates, date)

  return (
    <div className="flex flex-wrap items-center gap-x-5.5 gap-y-1">
      <nav aria-label="Date" className="flex items-center gap-x-4">
        {earlier ? (
          <Step date={earlier} label="Earlier days">
            <ChevronLeft aria-hidden className="size-5" />
          </Step>
        ) : null}
        {shown.map((day) => (
          <Link
            key={day}
            to="/"
            search={{ date: day }}
            resetScroll={false}
            activeProps={{ 'aria-current': undefined }}
            aria-current={day === date ? 'date' : undefined}
            className={tabClasses}
          >
            {shortWeekday(day)} {Number(day.slice(-2))}
          </Link>
        ))}
        {later ? (
          <Step date={later} label="Later days">
            <ChevronRight aria-hidden className="size-5" />
          </Step>
        ) : null}
      </nav>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            aria-label={`Pick a day. Showing ${shortWeekday(date)}, ${shortDate(date)}`}
          >
            <CalendarDays aria-hidden className="size-4.5" />
            {shortDate(date)}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" aria-label="Days with games">
          <Calendar
            mode="single"
            required
            autoFocus
            selected={toCalendar(date)}
            defaultMonth={toCalendar(date)}
            startMonth={toCalendar(dates[0])}
            endMonth={toCalendar(dates[dates.length - 1])}
            disabled={(day) => !dates.includes(fromCalendar(day))}
            onSelect={(day) => {
              setOpen(false)
              void navigate({
                to: '/',
                search: { date: fromCalendar(day) },
                resetScroll: false,
              })
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

interface StepProps {
  date: string
  label: string
  children: ReactNode
}

function Step({ date, label, children }: StepProps) {
  return (
    <Link
      to="/"
      search={{ date }}
      resetScroll={false}
      activeProps={{ 'aria-current': undefined }}
      aria-label={label}
      className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
    >
      {children}
    </Link>
  )
}
