import { cn } from 'cn'
import { Tabs as TabsPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'

export function Tabs({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn('flex flex-col gap-3.5', className)}
      {...props}
    />
  )
}

export function TabsList({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn('flex gap-4', className)}
      {...props}
    />
  )
}

/** Shared with links that switch between views, so both look the same. */
export const tabClasses =
  'inline-flex min-h-12 items-center border-y-4 border-transparent px-1 font-bold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground aria-[current]:border-b-primary aria-[current]:text-foreground data-[state=active]:border-b-primary data-[state=active]:text-foreground'

export function TabsTrigger({
  className,
  ...props
}: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(tabClasses, className)}
      {...props}
    />
  )
}

export function TabsContent(
  props: ComponentProps<typeof TabsPrimitive.Content>,
) {
  return <TabsPrimitive.Content data-slot="tabs-content" {...props} />
}
