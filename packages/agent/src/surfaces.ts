import {
  LINE_STATS,
  STATS,
  STAT_LABELS,
  average,
  counted,
  getTeam,
  headlineOf,
  lastName,
  latestDate,
  linesIn,
  loadedDays,
  recordOf,
  shortDate,
  standings,
  storyOf,
  teamAveragesSource,
  updatedOn,
  weekday,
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
import {
  gamesBetween,
  gamesOf,
  lineTotal,
  mvpRace,
  seasonLeaders,
  shares,
  shortName,
  winShare,
  winsIn,
} from '@hoopside/stats'
import type { Comparison, TeamComparison } from '@hoopside/stats'
import {
  action,
  bind,
  component,
  each,
  surface as operations,
} from '@hoopside/surfaces'
import type { A2UIOperation, SurfaceComponent } from '@hoopside/surfaces'

import {
  bestLineHeadline,
  comparisonHeadline,
  dayLeadersHeadline,
  marginsHeadline,
  playerHeadline,
  raceHeadline,
  seasonLeadersHeadline,
  standingsHeadline,
  teamComparisonHeadline,
  teamHeadline,
} from './headlines'

/**
 * The A2UI surfaces the agent draws.
 *
 * Each builder returns A2UI v0.9 operations: create a surface, describe its
 * components, fill its data model. The model decides *which* surface to show;
 * the layout and the numbers in it come from here and from the league, so
 * nothing on screen is made up.
 */
export interface Answer {
  headline: string
  operations: A2UIOperation[]
}

interface AnswerParts {
  headline: string
  note?: string
  /** Components for the middle of the answer; `body` is the one drawn. */
  body: SurfaceComponent[]
  data: Record<string, unknown>
  next: string[]
  source: string
  /** What the agent really did, in order. */
  steps: string[]
}

/** How many of a team's games its answer shows. */
const RECENT_GAMES = 4

const LINE_COLUMNS = ['PTS', 'REB', 'AST']

const QUESTIONS_AND_SOURCE: SurfaceComponent[] = [
  component('next', 'NextQuestions', { children: each('/next', 'question') }),
  component('question', 'QuestionButton', {
    question: bind('question'),
    action: action('ask', { question: bind('question') }),
  }),
  component('provenance', 'Provenance', {
    source: bind('/source'),
    steps: bind('/steps'),
  }),
]

/** Every answer reads the same way: headline, body, what's next, source. */
function answer(surfaceId: string, parts: AnswerParts): Answer {
  const { headline, note = '', body, data, next, source, steps } = parts
  return {
    headline,
    operations: operations(
      surfaceId,
      [
        component('root', 'Stack', {
          children: ['headline', 'body', 'next', 'provenance'],
        }),
        component('headline', 'Headline', {
          title: bind('/headline'),
          note: bind('/note'),
        }),
        ...body,
        ...QUESTIONS_AND_SOURCE,
      ],
      {
        ...data,
        headline,
        note,
        next: next.map((question) => ({ question })),
        source,
        steps: [...steps, 'Sent it here as A2UI components.'],
      },
    ),
  }
}

/** One row template, repeated over `/rows`. */
function table(label: string, columns: string[], strong?: number) {
  return [
    component('body', 'StatTable', {
      label,
      columns,
      children: each('/rows', 'row'),
    }),
    component('row', 'StatRow', {
      teamId: bind('teamId'),
      name: bind('name'),
      cells: bind('cells'),
      ...(strong === undefined ? {} : { strong }),
    }),
  ]
}

const BAR = component('bar', 'Bar', {
  teamId: bind('teamId'),
  name: bind('name'),
  value: bind('value'),
  share: bind('share'),
  lead: bind('lead'),
})

const SCORES = [
  component('body', 'ScoreGrid', { children: each('/games', 'game') }),
  component('game', 'ScoreCard', {
    day: bind('day'),
    awayTeamId: bind('awayTeamId'),
    awayScore: bind('awayScore'),
    awayRecord: bind('awayRecord'),
    homeTeamId: bind('homeTeamId'),
    homeScore: bind('homeScore'),
    homeRecord: bind('homeRecord'),
    action: action('open_game', { gameId: bind('gameId') }),
  }),
]

function scoreData({ id, date, away, home }: Game) {
  return {
    gameId: id,
    day: `${weekday(date)}, ${shortDate(date)}`,
    awayTeamId: away.teamId,
    awayScore: away.score,
    awayRecord: away.record ?? '',
    homeTeamId: home.teamId,
    homeScore: home.score,
    homeRecord: home.record ?? '',
  }
}

function seasonCells({ averages }: Player): string[] {
  return LINE_STATS.map((stat) => average(averages[stat]))
}

function lineCells(line: GameLine): string[] {
  return LINE_STATS.map((stat) => String(line[stat]))
}

function lineRow(line: GameLine) {
  return { teamId: line.teamId, name: line.name, cells: lineCells(line) }
}

function barData(
  entries: readonly { teamId: string; name: string }[],
  values: readonly number[],
  print: (value: number) => string,
) {
  const lengths = shares(values)
  return entries.map(({ teamId, name }, index) => ({
    teamId,
    name,
    value: print(values[index]),
    share: lengths[index],
    lead: values[index] === values[0],
  }))
}

const howIs = (league: League, name: string) =>
  `How is ${shortName(league, name)} playing?`
const howAre = (team: Team) => `How are the ${team.name} doing?`
const compare = (league: League, one: string, other: string) =>
  `Compare ${shortName(league, one)} and ${shortName(league, other)}`

const compareTeams = (one: Team, other: Team) =>
  `Compare the ${one.name} and the ${other.name}`

const latestDay = (league: League) => weekday(latestDate(league))

/** "ESPN season averages, Dec 30." */
const sourceOf = (league: League, what: string, date = updatedOn(league)) =>
  `${league.origin.source} ${what}, ${shortDate(date)}.`

/** Someone to compare a player with: whoever is next in the talk of the day. */
function rivalOf(league: League, name: string): Player | undefined {
  return [...mvpRace(league), ...seasonLeaders(league, 'points')].find(
    (player) => player.name !== name,
  )
}

/** The best other team in a team's conference. */
function rivalTeamOf(league: League, team: Team): Team | undefined {
  return standings(league, team.conference).find(({ id }) => id !== team.id)
}

export function raceSurface(
  league: League,
  id: string,
  players: readonly Player[],
): Answer {
  const [first, second, third] = players
  const { source, date } = league.mvpRace
  const isOlder = date !== undefined && date < latestDate(league)
  return answer(id, {
    headline: raceHeadline(players),
    note: `${lastName(third.name)} is third.${isOlder ? ` This ranking came out before ${latestDay(league)}’s games.` : ''}`,
    body: table('MVP race', [...LINE_COLUMNS, 'Team'], 0),
    data: {
      rows: players.map((player) => ({
        teamId: player.teamId,
        name: player.name,
        cells: [
          ...seasonCells(player),
          recordOf(getTeam(league, player.teamId)),
        ],
      })),
    },
    next: [compare(league, first.name, second.name), howIs(league, third.name)],
    source: `Ranking: ${source}${date ? `, ${shortDate(date)}` : ''}. ${sourceOf(league, 'averages and records')}`,
    steps: [
      'Looked up the MVP ranking.',
      'Added each player’s season averages and team record.',
      'Chose a table.',
    ],
  })
}

export function comparisonSurface(
  league: League,
  id: string,
  comparison: Comparison,
): Answer {
  const { left, right, stats } = comparison
  return answer(id, {
    headline: comparisonHeadline(comparison),
    note: 'Season averages per game.',
    body: [
      component('body', 'Duel', {
        leftTeamId: bind('/left/teamId'),
        leftName: bind('/left/name'),
        rightTeamId: bind('/right/teamId'),
        rightName: bind('/right/name'),
        children: each('/stats', 'stat'),
      }),
      component('stat', 'DuelRow', {
        label: bind('label'),
        left: bind('left'),
        right: bind('right'),
        leftShare: bind('leftShare'),
        rightShare: bind('rightShare'),
      }),
    ],
    data: {
      left: { teamId: left.teamId, name: left.name },
      right: { teamId: right.teamId, name: right.name },
      stats: stats.map((row) => {
        const [leftShare, rightShare] = shares([row.left, row.right])
        return {
          label: STAT_LABELS[row.stat],
          left: average(row.left),
          right: average(row.right),
          leftShare,
          rightShare,
        }
      }),
    },
    next: [howIs(league, left.name), 'Who leads the MVP race?'],
    source: sourceOf(league, 'season averages'),
    steps: [
      'Looked up season averages for both players.',
      `Counted who is ahead in ${stats.length} categories.`,
      'Chose a side-by-side comparison.',
    ],
  })
}

export function teamComparisonSurface(
  league: League,
  id: string,
  comparison: TeamComparison,
): Answer {
  const { left, right, stats } = comparison
  const haveMet = gamesBetween(league, left.id, right.id).length > 0
  return answer(id, {
    headline: teamComparisonHeadline(comparison),
    note: 'Season averages per game. The outer edge is the league’s best team, the inner ring its lowest.',
    body: [
      component('body', 'TeamPolygon', {
        leftTeamId: bind('/left/teamId'),
        leftName: bind('/left/name'),
        rightTeamId: bind('/right/teamId'),
        rightName: bind('/right/name'),
        axes: bind('/axes'),
      }),
    ],
    data: {
      left: { teamId: left.id, name: left.name },
      right: { teamId: right.id, name: right.name },
      axes: stats.map((row) => ({
        label: STAT_LABELS[row.stat],
        left: average(row.left),
        right: average(row.right),
        leftShare: row.leftShare,
        rightShare: row.rightShare,
      })),
    },
    next: [
      howAre(left),
      ...(haveMet
        ? [`What happened when the ${left.name} played the ${right.name}?`]
        : []),
    ],
    source: `${teamAveragesSource(league)} team averages, ${shortDate(updatedOn(league))}.`,
    steps: [
      'Looked up season averages for both teams.',
      'Placed them between the league’s lowest and highest team.',
      `Counted who is ahead in ${stats.length} categories.`,
      'Chose a team polygon.',
    ],
  })
}

export function playerSurface(
  league: League,
  id: string,
  name: string,
  player: Player | undefined,
  line: GameLine | undefined,
): Answer {
  const teamId = player?.teamId ?? line?.teamId
  const rival = rivalOf(league, name)
  const date = latestDate(league)
  const day = weekday(date)
  return answer(id, {
    headline: playerHeadline(league, name, player, line, day),
    note: player
      ? `${counted(player.games, 'game')} played, shooting ${average(player.averages.fieldGoals)}% from the field.`
      : 'Season averages are loaded for top scorers only.',
    body: table(name, LINE_COLUMNS),
    data: {
      rows: [
        ...(player
          ? [{ teamId, name: 'Season average', cells: seasonCells(player) }]
          : []),
        ...(line
          ? [
              {
                teamId,
                name: `${day}, ${shortDate(date)}`,
                cells: lineCells(line),
              },
            ]
          : []),
      ],
    },
    next: [
      ...(player && rival ? [compare(league, name, rival.name)] : []),
      ...(teamId ? [howAre(getTeam(league, teamId))] : []),
    ],
    source: sourceOf(league, 'averages and game leaders'),
    steps: [
      `Looked for ${lastName(name)} in season averages and ${day}’s game leaders.`,
      ...(player && line ? ['Set the night against the season.'] : []),
      'Chose a table.',
    ],
  })
}

/**
 * Season leaders in every stat at once, opened on the one asked for. The tabs
 * write to `/stat` in the data model, so switching needs no new answer.
 */
export function seasonLeadersSurface(
  league: League,
  id: string,
  stat: Stat,
): Answer {
  const boards = STATS.map((key) => ({
    key,
    players: seasonLeaders(league, key),
  }))
  const headline = seasonLeadersHeadline(stat, seasonLeaders(league, stat))
  const [first, second] = seasonLeaders(league, stat)
  return {
    headline,
    operations: operations(
      id,
      [
        component('root', 'Stack', {
          children: ['tabs', 'next', 'provenance'],
        }),
        component('tabs', 'StatTabs', {
          label: 'Stat',
          options: STATS.map((key) => STAT_LABELS[key]),
          value: bind('/stat'),
          children: STATS.map((key) => `board-${key}`),
        }),
        ...STATS.flatMap((key) => [
          component(`board-${key}`, 'Stack', {
            children: [`headline-${key}`, `bars-${key}`],
          }),
          component(`headline-${key}`, 'Headline', {
            title: bind(`/boards/${key}/headline`),
            note: bind(`/boards/${key}/note`),
          }),
          component(`bars-${key}`, 'BarList', {
            children: each(`/boards/${key}/rows`, 'bar'),
          }),
        ]),
        BAR,
        ...QUESTIONS_AND_SOURCE,
      ],
      {
        stat: STAT_LABELS[stat],
        boards: Object.fromEntries(
          boards.map(({ key, players }) => [
            key,
            {
              headline: seasonLeadersHeadline(key, players),
              note:
                key === 'points'
                  ? `Players with at least ${counted(league.minimumGames, 'game')}.`
                  : `Covers ${league.players.length} of the league’s highest scorers, not every player.`,
              rows: barData(
                players,
                players.map(({ averages }) => averages[key]),
                average,
              ),
            },
          ]),
        ),
        next: [
          compare(league, first.name, second.name),
          stat === 'assists'
            ? 'Who scores the most points?'
            : 'Who leads the league in assists?',
        ].map((question) => ({ question })),
        source: sourceOf(league, 'season averages'),
        steps: [
          `Ranked ${league.players.length} players in ${STATS.length} stats.`,
          `Chose bar charts, opened on ${STAT_LABELS[stat].toLowerCase()}.`,
          'Sent them here as A2UI components. The tabs work without asking again.',
        ],
      },
    ),
  }
}

export function dayLeadersSurface(
  league: League,
  id: string,
  stat: LineStat,
  lines: readonly GameLine[],
): Answer {
  const day = latestDay(league)
  return answer(id, {
    headline: dayLeadersHeadline(stat, lines, day),
    note: 'Counts the listed game leader for each team.',
    body: [
      component('body', 'BarList', { children: each('/rows', 'bar') }),
      BAR,
    ],
    data: {
      rows: barData(
        lines,
        lines.map((line) => line[stat]),
        String,
      ),
    },
    next: [
      `Who had the best night on ${day}?`,
      `Who leads the league in ${stat}?`,
    ],
    source: sourceOf(league, 'game leaders', latestDate(league)),
    steps: [
      `Looked up ${day}’s game leaders.`,
      `Ranked them by ${stat}.`,
      'Chose a bar chart.',
    ],
  })
}

export function bestLinesSurface(
  league: League,
  id: string,
  lines: readonly GameLine[],
): Answer {
  const day = latestDay(league)
  return answer(id, {
    headline: bestLineHeadline(lines[0], day),
    note: 'Ranked by points, rebounds and assists added together.',
    body: table(`${day}’s best nights`, [...LINE_COLUMNS, 'Total'], 3),
    data: {
      rows: lines.map((line) => ({
        ...lineRow(line),
        cells: [...lineCells(line), String(lineTotal(line))],
      })),
    },
    next: [howIs(league, lines[0].name), `Who had the most assists on ${day}?`],
    source: sourceOf(league, 'game leaders', latestDate(league)),
    steps: [
      `Looked up ${day}’s game leaders.`,
      'Added up points, rebounds and assists.',
      'Chose a table.',
    ],
  })
}

export function standingsSurface(
  league: League,
  id: string,
  teams: readonly Team[],
  conference?: Conference,
): Answer {
  return answer(id, {
    headline: standingsHeadline(teams[0], conference),
    body: table('Standings', ['W', 'L', 'Win %'], 2),
    data: {
      rows: teams.map((team) => ({
        teamId: team.id,
        name: team.name,
        cells: [
          String(team.wins),
          String(team.losses),
          winShare(team).toFixed(3).replace(/^0/, ''),
        ],
      })),
    },
    next: [
      howAre(teams[0]),
      conference === 'East' ? 'Who leads the West?' : 'Who leads the East?',
    ],
    source: sourceOf(league, 'standings'),
    steps: [
      'Looked up the standings.',
      `Took the best ${teams.length} records.`,
      'Chose a table.',
    ],
  })
}

export function marginsSurface(
  league: League,
  id: string,
  order: 'closest' | 'biggest',
  games: readonly Game[],
  pool: readonly Game[],
  days: string,
): Answer {
  const { teamId } =
    games[0].home.score > games[0].away.score ? games[0].home : games[0].away
  return answer(id, {
    headline: marginsHeadline(league, order, games, pool),
    note: `Out of ${counted(pool.length, 'game')} ${days}.`,
    body: SCORES,
    data: { games: games.map(scoreData) },
    next: [
      order === 'biggest'
        ? 'Which games were closest?'
        : 'What was the biggest win?',
      howAre(getTeam(league, teamId)),
    ],
    source: `${league.origin.source} final scores.`,
    steps: [
      `Went through ${counted(pool.length, 'final score')}.`,
      'Sorted them by winning margin.',
      'Chose score cards.',
    ],
  })
}

export function teamSurface(league: League, id: string, team: Team): Answer {
  const games = gamesOf(league, team.id).slice(0, RECENT_GAMES)
  const wins = winsIn(games, team.id)
  const rival = rivalTeamOf(league, team)
  return answer(id, {
    headline: teamHeadline(team),
    note:
      games.length > 0
        ? `They won ${wins} of their last ${counted(games.length, 'game')}.`
        : `They didn’t play ${loadedDays(league)}.`,
    body: SCORES,
    data: { games: games.map(scoreData) },
    next: [
      ...(rival ? [compareTeams(team, rival)] : []),
      `Who leads the ${team.conference}?`,
      'Which games were closest?',
    ],
    source: sourceOf(league, 'scores and standings'),
    steps: [
      `Looked up the ${team.name} in the standings.`,
      'Found their latest games.',
      'Chose score cards.',
    ],
  })
}

export function gameSurface(league: League, id: string, game: Game): Answer {
  const lines = linesIn(game)
  return answer(id, {
    headline: headlineOf(league, game),
    note: storyOf(league, game),
    body:
      lines.length > 0
        ? [
            component('body', 'Stack', { children: ['scores', 'leaders'] }),
            ...SCORES.map((part) =>
              part.id === 'body' ? { ...part, id: 'scores' } : part,
            ),
            ...table('Game leaders', LINE_COLUMNS, 0).map((part) =>
              part.id === 'body' ? { ...part, id: 'leaders' } : part,
            ),
          ]
        : SCORES,
    data: { games: [scoreData(game)], rows: lines.map(lineRow) },
    next: [
      howAre(getTeam(league, game.away.teamId)),
      howAre(getTeam(league, game.home.teamId)),
    ],
    source: sourceOf(league, 'scores', game.date),
    steps: [
      'Found the game in the results.',
      ...(lines.length > 0 ? ['Added each team’s leader.'] : []),
      lines.length > 0
        ? 'Chose a score card and a table.'
        : 'Chose a score card.',
    ],
  })
}
