import { createCatalog } from '@copilotkit/a2ui-renderer'
import type { CatalogRenderers, RendererProps } from '@copilotkit/a2ui-renderer'
import { CATALOG_ID, catalogDefinitions } from '@hoopside/surfaces'
import { cn } from 'cn'
import { Fragment } from 'react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useHoopSide } from '@/features/agent/hooks/use-hoopside'
import { RankedBar } from '@/features/league/components/RankedBar'
import { Scoreline } from '@/features/league/components/Scoreline'
import { TeamBadge } from '@/features/league/components/TeamBadge'

import { DuelRow } from './components/DuelRow'
import { Provenance } from './components/Provenance'
import { TeamPolygon } from './components/TeamPolygon'

/** A child is an id, or an id with its row's data path in a list template. */
type Child = string | { id: string; basePath?: string }

function childrenOf(of: unknown, render: RendererProps['children']) {
  return (Array.isArray(of) ? (of as Child[]) : []).map((child): ReactNode => {
    const { id, basePath } =
      typeof child === 'string' ? { id: child, basePath: undefined } : child
    return (
      <Fragment key={`${id}${basePath ?? ''}`}>{render(id, basePath)}</Fragment>
    )
  })
}

/** How each component in `@hoopside/surfaces` looks on this site. */
const renderers: CatalogRenderers<typeof catalogDefinitions> = {
  Stack: ({ props, children }) => (
    <div className="flex flex-col gap-4.5">
      {childrenOf(props.children, children)}
    </div>
  ),
  Headline: ({ props }) => (
    <header>
      <h2 className="display text-[clamp(25px,2.5vw,31px)] leading-[1.12] text-balance">
        {props.title}
      </h2>
      {props.note ? <p className="mt-1.5">{props.note}</p> : null}
    </header>
  ),
  StatTable: ({ props, children }) => (
    <Table aria-label={props.label} className="text-[1.0625rem]">
      <TableHeader>
        <TableRow>
          <TableHead>
            <span className="sr-only">Name</span>
          </TableHead>
          {props.columns.map((column) => (
            <TableHead key={column} numeric>
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>{childrenOf(props.children, children)}</TableBody>
    </Table>
  ),
  StatRow: ({ props }) => (
    <TableRow>
      <TableCell className="py-2.5">
        <span className="flex items-center gap-2.5">
          <TeamBadge teamId={props.teamId} size="sm" />
          {props.name}
        </span>
      </TableCell>
      {props.cells.map((cell, index) => (
        <TableCell
          key={index}
          numeric
          className={cn(index === props.strong && 'font-bold')}
        >
          {cell}
        </TableCell>
      ))}
    </TableRow>
  ),
  BarList: ({ props, children }) => (
    <div className="flex flex-col gap-3.5 text-[1.0625rem]">
      {childrenOf(props.children, children)}
    </div>
  ),
  Bar: ({ props }) => <RankedBar {...props} />,
  StatTabs: ({ props, children }) => {
    const panels = childrenOf(props.children, children)
    return (
      <Tabs
        value={props.value}
        onValueChange={(option) => props.setValue(option)}
      >
        <TabsList aria-label={props.label} className="overflow-x-auto">
          {props.options.map((option) => (
            <TabsTrigger key={option} value={option}>
              {option}
            </TabsTrigger>
          ))}
        </TabsList>
        {props.options.map((option, index) => (
          <TabsContent key={option} value={option}>
            {panels[index]}
          </TabsContent>
        ))}
      </Tabs>
    )
  },
  Duel: ({ props, children }) => (
    <div>
      <div className="flex gap-5 pb-3.5">
        <DuelSide teamId={props.leftTeamId} name={props.leftName} />
        <DuelSide teamId={props.rightTeamId} name={props.rightName} />
      </div>
      {childrenOf(props.children, children)}
    </div>
  ),
  DuelRow: ({ props }) => <DuelRow {...props} />,
  TeamPolygon: ({ props }) => <TeamPolygon {...props} />,
  ScoreGrid: ({ props, children }) => (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-x-10">
      {childrenOf(props.children, children)}
    </div>
  ),
  ScoreCard: ({ props }) => (
    <div className="border-t border-border pt-4 pb-2">
      <p className="mb-2.5 text-[0.9375rem] text-muted-foreground">
        {props.day}
      </p>
      <Scoreline
        away={{
          teamId: props.awayTeamId,
          score: props.awayScore,
          record: props.awayRecord,
        }}
        home={{
          teamId: props.homeTeamId,
          score: props.homeScore,
          record: props.homeRecord,
        }}
      />
      <div className="text-center">
        <Button variant="link" onClick={() => void props.action()}>
          Open game
        </Button>
      </div>
    </div>
  ),
  NextQuestions: ({ props, children }) => (
    <div className="flex flex-wrap gap-2.5">
      {childrenOf(props.children, children)}
    </div>
  ),
  QuestionButton: function QuestionButton({ props }) {
    const { busy } = useHoopSide()
    return (
      <Button
        variant="outline"
        disabled={busy}
        onClick={() => void props.action()}
      >
        {props.question}
      </Button>
    )
  },
  Provenance: ({ props }) => <Provenance {...props} />,
}

function DuelSide({ teamId, name }: { teamId: string; name: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
      <TeamBadge teamId={teamId} size="xl" />
      <p className="text-lg leading-tight font-bold">{name}</p>
    </div>
  )
}

export const catalog = createCatalog(catalogDefinitions, renderers, {
  catalogId: CATALOG_ID,
})
