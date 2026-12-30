import { fold, gameDates, lastName, linesIn, shortDate } from '@hoopside/league'
import type { League, Team } from '@hoopside/league'

const NICKNAMES: Record<string, string> = {
  sga: 'Shai Gilgeous-Alexander',
  shai: 'Shai Gilgeous-Alexander',
  wemby: 'Victor Wembanyama',
  steph: 'Stephen Curry',
  blazers: 'Trail Blazers',
  sixers: '76ers',
  cavs: 'Cavaliers',
  mavs: 'Mavericks',
  wolves: 'Timberwolves',
}

/** Everyone with an average, or a line in a game. */
export function playerNames({ players, games }: League): string[] {
  return [
    ...new Set([
      ...players.map(({ name }) => name),
      ...games.flatMap(linesIn).map(({ name }) => name),
    ]),
  ]
}

/** Where a folded name starts in folded text as whole words, or -1. */
function position(text: string, name: string): number {
  return ` ${text} `.indexOf(` ${name} `)
}

/** The names a text mentions, in the order it mentions them. */
function mentioned<T>(
  text: string,
  options: readonly T[],
  formsOf: (option: T) => string[],
): T[] {
  const folded = fold(text)
  return options
    .map((option) => {
      const found = formsOf(option)
        .map((form) => position(folded, fold(form)))
        .filter((at) => at >= 0)
      return { option, at: found.length > 0 ? Math.min(...found) : -1 }
    })
    .filter(({ at }) => at >= 0)
    .toSorted((a, b) => a.at - b.at)
    .map(({ option }) => option)
}

function nicknamesOf(name: string): string[] {
  return Object.keys(NICKNAMES).filter((nick) => NICKNAMES[nick] === name)
}

/**
 * Players named in full, by last name or by nickname; else by first name. A
 * full name settles which of two players with the same last name is meant.
 */
export function playersIn(league: League, text: string): string[] {
  const names = playerNames(league)
  const inFull = mentioned(text, names, (name) => [name])
  const byLastName = mentioned(text, names, (name) => [
    lastName(name),
    ...nicknamesOf(name),
  ]).filter(
    (name) =>
      inFull.includes(name) ||
      inFull.every((other) => lastName(other) !== lastName(name)),
  )
  return byLastName.length > 0
    ? byLastName
    : mentioned(text, names, (name) => [name.split(' ')[0]])
}

/** The shortest name that `playersIn` takes for this player and no other. */
export function shortName(league: League, name: string): string {
  const short = lastName(name)
  return playersIn(league, short).length === 1 ? short : name
}

export function teamsIn({ teams }: League, text: string): Team[] {
  return mentioned(text, teams, ({ name }) => [
    name,
    name.replace(/s$/, ''),
    ...nicknamesOf(name),
  ])
}

/** The day with games a text names, written the way `shortDate` writes it. */
export function dateIn(league: League, text: string): string | undefined {
  return mentioned(text, gameDates(league), (date) => [shortDate(date)]).at(0)
}
