import { cn } from 'cn'
import type { ComponentProps } from 'react'

export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <table
      data-slot="table"
      className={cn('w-full border-collapse tabular-nums', className)}
      {...props}
    />
  )
}

export function TableHeader(props: ComponentProps<'thead'>) {
  return <thead data-slot="table-header" {...props} />
}

export function TableBody(props: ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" {...props} />
}

export function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'border-t border-border first:in-[thead]:border-0',
        className,
      )}
      {...props}
    />
  )
}

interface CellProps {
  /** Numbers line up on the right. */
  numeric?: boolean
}

export function TableHead({
  className,
  numeric,
  ...props
}: ComponentProps<'th'> & CellProps) {
  return (
    <th
      data-slot="table-head"
      scope="col"
      className={cn(
        'pb-1.5 text-[0.9375rem] font-normal text-muted-foreground',
        numeric ? 'pl-3 text-right' : 'text-left',
        className,
      )}
      {...props}
    />
  )
}

export function TableCell({
  className,
  numeric,
  ...props
}: ComponentProps<'td'> & CellProps) {
  return (
    <td
      data-slot="table-cell"
      className={cn('py-1.5', numeric && 'pl-3 text-right', className)}
      {...props}
    />
  )
}
