import { cn } from 'cn'
import type { ComponentProps } from 'react'

/** White on dark, the one bright field on a page. */
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      className={cn(
        'min-h-11 w-full min-w-0 rounded-full bg-input px-4 text-base text-background placeholder:text-[#5a626d]',
        className,
      )}
      {...props}
    />
  )
}
