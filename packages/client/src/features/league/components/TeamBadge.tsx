import { findTeam } from '@hoopside/league'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'

import { useLeague } from '../hooks/use-league'

const badge = cva(
  'inline-flex shrink-0 items-center justify-center rounded-full',
  {
    variants: {
      size: {
        xs: 'size-6 text-[0.5625rem]',
        sm: 'size-8 text-xs',
        md: 'size-10 text-sm',
        lg: 'size-12 text-[1.0625rem]',
        xl: 'size-14 text-xl',
        hero: 'size-[clamp(96px,12vw,160px)] text-5xl',
      },
      known: {
        true: 'bg-white',
        false: 'bg-muted display text-foreground',
      },
    },
    defaultVariants: { size: 'md' },
  },
)

interface TeamBadgeProps extends Pick<VariantProps<typeof badge>, 'size'> {
  teamId: string
}

/**
 * A team's logo on a white disc, which keeps the dark logos readable. A team
 * the league doesn't know shows its code. Hidden from screen readers: a name
 * always stands next to it.
 */
export function TeamBadge({ teamId, size }: TeamBadgeProps) {
  const team = findTeam(useLeague(), teamId)
  return (
    <span aria-hidden className={badge({ size, known: Boolean(team) })}>
      {team ? (
        <img
          src={`/teams/${team.id}.svg`}
          alt=""
          className="size-4/5 object-contain"
        />
      ) : (
        teamId
      )}
    </span>
  )
}
