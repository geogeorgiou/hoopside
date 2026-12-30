import { LOWEST_SHARE } from '@hoopside/stats'
import { cn } from 'cn'

import { TeamBadge } from '@/features/league/components/TeamBadge'

interface Axis {
  label: string
  left: string
  right: string
  /** Distances from the centre, 0 to 100. */
  leftShare: number
  rightShare: number
}

interface TeamPolygonProps {
  leftTeamId: string
  leftName: string
  rightTeamId: string
  rightName: string
  axes: readonly Axis[]
}

type Side = 'left' | 'right'

interface Point {
  x: number
  y: number
}

const SIDES = ['right', 'left'] as const
const RADIUS = 100
/** Half the drawing's width: the radius, and room for labels beside it. */
const HALF_WIDTH = 185
/** How far out labels stand, against the radius. */
const LABEL_AT = 1.09
/** Corners further out than this have their label beside them. */
const BESIDE = 0.9

const OUTLINES: Record<Side, string> = {
  left: 'fill-primary/20 stroke-primary',
  right: 'fill-link/15 stroke-link [stroke-dasharray:6_4]',
}

/** A point on one axis; the first axis points straight up. */
function pointOn(index: number, count: number, distance: number): Point {
  const angle = (index / count) * 2 * Math.PI - Math.PI / 2
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance }
}

function outline(distances: readonly number[]): string {
  return distances
    .map((distance, index) => pointOn(index, distances.length, distance))
    .map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`)
    .join(' ')
}

/** Two teams' averages as overlapping shapes, with the numbers around them. */
export function TeamPolygon({
  leftTeamId,
  leftName,
  rightTeamId,
  rightName,
  axes,
}: TeamPolygonProps) {
  const corners = axes.map((_, index) => pointOn(index, axes.length, RADIUS))
  const height = Math.max(...corners.map(({ y }) => y)) + RADIUS
  return (
    <div>
      <div aria-hidden className="flex gap-5">
        <Team side="left" teamId={leftTeamId} name={leftName} />
        <Team side="right" teamId={rightTeamId} name={rightName} />
      </div>
      <div aria-hidden className="mx-auto max-w-110 py-20">
        <div className="relative">
          <svg
            viewBox={`${-HALF_WIDTH} ${-RADIUS} ${HALF_WIDTH * 2} ${height}`}
            className="block w-full overflow-visible"
          >
            <g className="fill-none stroke-edge">
              {[RADIUS, LOWEST_SHARE].map((distance) => (
                <polygon
                  key={distance}
                  points={outline(axes.map(() => distance))}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {corners.map(({ x, y }, index) => (
                <line
                  key={axes[index].label}
                  x2={x}
                  y2={y}
                  className="stroke-border"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>
            {SIDES.map((side) => (
              <polygon
                key={side}
                points={outline(axes.map((axis) => axis[`${side}Share`]))}
                className={cn('stroke-2', OUTLINES[side])}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {axes.map((axis, index) => (
            <AxisLabel
              key={axis.label}
              axis={axis}
              corner={corners[index]}
              height={height}
            />
          ))}
        </div>
      </div>
      <table className="sr-only">
        <caption>{`${leftName} and ${rightName}, season averages`}</caption>
        <thead>
          <tr>
            <th scope="col">Stat</th>
            <th scope="col">{leftName}</th>
            <th scope="col">{rightName}</th>
          </tr>
        </thead>
        <tbody>
          {axes.map(({ label, left, right }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{left}</td>
              <td>{right}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Team({
  side,
  teamId,
  name,
}: {
  side: Side
  teamId: string
  name: string
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
      <TeamBadge teamId={teamId} size="xl" />
      <p className="flex items-center gap-2 text-lg leading-tight font-bold">
        <Key side={side} />
        {name}
      </p>
    </div>
  )
}

/** A piece of a team's outline, wherever its name or number stands. */
function Key({ side }: { side: Side }) {
  return (
    <span
      className={cn(
        'w-4 shrink-0 border-t-2',
        side === 'left' ? 'border-primary' : 'border-dashed border-link',
      )}
    />
  )
}

function AxisLabel({
  axis,
  corner,
  height,
}: {
  axis: Axis
  corner: Point
  height: number
}) {
  const x = corner.x * LABEL_AT
  const y = corner.y * LABEL_AT
  const beside = Math.abs(corner.x) > RADIUS * BESIDE
  const above = corner.y < 0
  const [shiftX, shiftY] = beside
    ? [corner.x > 0 ? 0 : -100, -50]
    : [-50, above ? -100 : 0]
  const { label, left, right, leftShare, rightShare } = axis
  return (
    <div
      className="absolute flex flex-col items-center text-[0.9375rem] leading-tight whitespace-nowrap tabular-nums"
      style={{
        left: `${((x + HALF_WIDTH) / (HALF_WIDTH * 2)) * 100}%`,
        top: `${((y + RADIUS) / height) * 100}%`,
        transform: `translate(${shiftX}%, ${shiftY}%)`,
      }}
    >
      <span className="text-muted-foreground">{label}</span>
      <Value side="left" value={left} lead={leftShare > rightShare} />
      <Value side="right" value={right} lead={rightShare > leftShare} />
    </div>
  )
}

function Value({
  side,
  value,
  lead,
}: {
  side: Side
  value: string
  lead: boolean
}) {
  return (
    <span className={cn('flex items-center gap-1.5', lead && 'font-bold')}>
      <Key side={side} />
      {value}
    </span>
  )
}
