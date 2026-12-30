import { CONFERENCES, standings } from '@hoopside/league'
import type { Conference } from '@hoopside/league'

import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TeamBadge } from '@/features/league/components/TeamBadge'
import { useLeague } from '@/features/league/hooks/use-league'

/** Seeds that make the playoffs or the play-in. */
const SHOWN = 10

export function Standings() {
  return (
    <Card>
      <Tabs defaultValue={CONFERENCES[0]}>
        <CardHeader>
          <CardTitle>Standings</CardTitle>
          <TabsList aria-label="Conference">
            {CONFERENCES.map((conference) => (
              <TabsTrigger key={conference} value={conference}>
                {conference}
              </TabsTrigger>
            ))}
          </TabsList>
        </CardHeader>
        {CONFERENCES.map((conference) => (
          <TabsContent key={conference} value={conference}>
            <StandingsTable conference={conference} />
          </TabsContent>
        ))}
      </Tabs>
    </Card>
  )
}

function StandingsTable({ conference }: { conference: Conference }) {
  const league = useLeague()
  return (
    <Table aria-label={`${conference} standings`}>
      <TableHeader>
        <TableRow>
          <TableHead>
            <span className="sr-only">Seed</span>
          </TableHead>
          <TableHead>Team</TableHead>
          <TableHead numeric>W</TableHead>
          <TableHead numeric>L</TableHead>
          <TableHead numeric>
            <abbr title="Games behind" className="no-underline">
              GB
            </abbr>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {standings(league, conference)
          .slice(0, SHOWN)
          .map(({ id, seed, name, wins, losses, gamesBehind }) => (
            <TableRow key={id}>
              <TableCell className="w-6">{seed}</TableCell>
              <TableCell>
                <span className="flex items-center gap-2">
                  <TeamBadge teamId={id} size="xs" />
                  {name}
                </span>
              </TableCell>
              <TableCell numeric>{wins}</TableCell>
              <TableCell numeric>{losses}</TableCell>
              <TableCell numeric>{gamesBehind || '-'}</TableCell>
            </TableRow>
          ))}
      </TableBody>
    </Table>
  )
}
