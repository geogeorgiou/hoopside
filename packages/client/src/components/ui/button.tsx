import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'

const buttonVariants = cva(
  'inline-flex max-w-full shrink-0 items-center justify-center gap-2 text-left wrap-anywhere transition-colors disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'rounded-full bg-primary font-bold text-primary-foreground hover:bg-primary/85',
        outline:
          'rounded-full border border-edge font-bold text-foreground hover:bg-accent',
        link: 'justify-start rounded-sm leading-snug font-medium text-link hover:underline',
      },
      size: {
        default: 'min-h-11 px-5 py-2',
        lg: 'min-h-12 px-7 py-2 text-lg',
        text: 'min-h-11 px-0',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

interface ButtonProps
  extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export function Button({
  className,
  variant,
  size = variant === 'link' ? 'text' : 'default',
  asChild = false,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className)
  return asChild ? (
    <Slot.Root data-slot="button" className={classes} {...props} />
  ) : (
    <button data-slot="button" type={type} className={classes} {...props} />
  )
}
