# 4. The league holds the whole season

## Status

Accepted. Changes how much [ADR 3](./0003-the-league-comes-from-espn-once-a-day.md) loads; the rest of it stands.

## Context

The live league held the last three days with games, read one day at a time. Fans want older scores, and a season read that way takes a request per day. ESPN's scoreboard refuses a range of dates, but answers for a whole month.

## Decision

- **Every month since October, on every load.** All finished games of the season so far, never the day under way. Nothing is kept from the load before, so a corrected score arrives with the next one.
- **Lines for the latest day only.** A line needs a box score, which is a request per game. For the whole season that would be hundreds.
- **A record is optional.** The NBA Cup final counts for neither team's record, and ESPN sends none. The game is kept, without one.
- **Answers stay short.** A team's answer shows its latest games, and two teams' answer their last meeting. A question can name another day.

## Consequences

- One load is a scoreboard per month, a box score per game on the latest day, and three more requests. A month is several megabytes, so late in the season a load takes longer than in October.
- The whole league still goes to the browser with every page: around a hundred kilobytes of scores by midseason, before compression.
- From July until the first game of the next season, a load finds last season or nothing. Finding nothing keeps the older league.
- "Closest game" and "biggest win" now mean the season's, unless a question names a day.
