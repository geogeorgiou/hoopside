import {
  STAT_LABELS,
  average,
  counted,
  describeLine,
  getTeam,
  lastName,
  marginOf,
  recordOf,
  winnerOf,
} from '@hoopside/league'
import type {
  Conference,
  Game,
  GameLine,
  League,
  LineStat,
  Player,
  Stat,
  Team,
} from '@hoopside/league'
import type { Comparison, TeamComparison } from '@hoopside/stats'

/**
 * The first line of every answer. Code writes it, from the same numbers the
 * surface shows, so a headline can't say something the table doesn't.
 */

function listed(names: readonly string[]): string {
  return new Intl.ListFormat('en-US').format(names)
}

export function raceHeadline([first, second]: readonly Player[]): string {
  return `${lastName(first.name)} leads the MVP race, ahead of ${lastName(second.name)}`
}

export function comparisonHeadline({
  left,
  right,
  stats,
  leftLeads,
  rightLeads,
}: Comparison): string {
  if (leftLeads === rightLeads) {
    return `${lastName(left.name)} and ${lastName(right.name)} split the ${stats.length} categories`
  }
  const leader = leftLeads > rightLeads ? left : right
  return `${lastName(leader.name)} leads in ${Math.max(leftLeads, rightLeads)} of ${stats.length} categories`
}

export function teamComparisonHeadline({
  left,
  right,
  stats,
  leftLeads,
  rightLeads,
}: TeamComparison): string {
  if (leftLeads === rightLeads) {
    return `${left.name} and ${right.name} split the categories`
  }
  const leader = leftLeads > rightLeads ? left : right
  return `${leader.name} lead in ${Math.max(leftLeads, rightLeads)} of ${stats.length} categories`
}

export function playerHeadline(
  league: League,
  name: string,
  player: Player | undefined,
  line: GameLine | undefined,
  day: string,
): string {
  if (player && line) {
    const season = player.averages.points
    const side = line.points >= season ? 'above' : 'below'
    return `${lastName(name)} scored ${line.points} on ${day}, ${side} a ${average(season)} season average`
  }
  if (player) {
    return `${lastName(name)} is averaging ${average(player.averages.points)} points for the ${getTeam(league, player.teamId).name}`
  }
  return line
    ? `${name} had ${describeLine(line)} on ${day}`
    : `There is nothing loaded for ${name}`
}

export function seasonLeadersHeadline(
  stat: Stat,
  players: readonly Player[],
): string {
  const best = players[0].averages[stat]
  const tied = players.filter((player) => player.averages[stat] === best)
  const scope = stat === 'points' ? '' : 'Among top scorers, '
  const who =
    tied.length > 1
      ? `${listed(tied.map(({ name }) => lastName(name)))} lead`
      : `${players[0].name} leads`
  const what =
    stat === 'fieldGoals'
      ? `${average(best)}% shooting`
      : `${average(best)} ${STAT_LABELS[stat].toLowerCase()} a game`
  return `${scope}${who} with ${what}`
}

export function dayLeadersHeadline(
  stat: LineStat,
  lines: readonly GameLine[],
  day: string,
): string {
  const best = lines[0][stat]
  const tied = lines.filter((line) => line[stat] === best)
  return `${listed(tied.map(({ name }) => lastName(name)))} had the most ${stat} on ${day}: ${best}`
}

export function bestLineHeadline(best: GameLine, day: string): string {
  return `${best.name} had ${day}’s best night: ${counted(best.points, 'point')}, ${counted(best.rebounds, 'rebound')}, ${counted(best.assists, 'assist')}`
}

export function standingsHeadline(leader: Team, conference?: Conference) {
  return `The ${leader.name} lead ${conference ? `the ${conference}` : 'the league'} at ${recordOf(leader)}`
}

export function marginsHeadline(
  league: League,
  order: 'closest' | 'biggest',
  games: readonly Game[],
  pool: readonly Game[],
): string {
  const margin = marginOf(games[0])
  if (order === 'biggest') {
    return `The ${getTeam(league, winnerOf(games[0]).teamId).name} had the biggest win, by ${margin}`
  }
  const tied = pool.filter((game) => marginOf(game) === margin).length
  const count = ['One game was', 'Two games were', 'Three games were'][tied - 1]
  return `${count ?? `${tied} games were`} decided by ${margin === 1 ? 'one point' : `${margin} points`}`
}

export function teamHeadline(team: Team): string {
  return `The ${team.name} are ${recordOf(team)}, number ${team.seed} in the ${team.conference}`
}
