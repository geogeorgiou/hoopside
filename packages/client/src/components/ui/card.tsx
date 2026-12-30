import { cn } from 'cn'
import type { ComponentProps } from 'react'

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      data-slot="card"
      className={cn(
        'flex flex-col gap-3.5 rounded-card bg-card p-5 text-card-foreground',
        className,
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn('flex items-center justify-between gap-3', className)}
      {...props}
    />
  )
}

export function CardTitle({
  className,
  children,
  ...props
}: ComponentProps<'h2'>) {
  return (
    <h2
      data-slot="card-title"
      className={cn('display text-2xl', className)}
      {...props}
    >
      {children}
    </h2>
  )
}

/** The small print at the bottom of a card. */
export function CardFooter({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot="card-footer"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}
