import { cn } from 'cn'
import type { ComponentProps } from 'react'

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        'rounded-card bg-muted motion-safe:animate-pulse',
        className,
      )}
      {...props}
    />
  )
}
