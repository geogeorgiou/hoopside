# 5. Teams have season averages

## Status

Accepted. Adds one request to what [ADR 3](./0003-the-league-comes-from-espn-once-a-day.md) and [ADR 4](./0004-the-league-holds-the-whole-season.md) load.

## Context

Two teams could only be compared by their last game. The league had averages for top scorers, not for teams.

Teams' averages sit close together. Measured from zero, any two teams draw nearly the same shape.

## Decision

- **Every team has averages.** ESPN answers for all of them in one request, and the usual rule holds: if it fails, so does the load. Before a team's first game they are zero, and the agent declines to compare it.
- **The team polygon is scaled to the league's range.** The lowest team in a stat is drawn a fifth of the way out, the highest at the edge. The averages stand at each corner, and the surface says what the edge and the inner ring mean.
- **The component gets averages and distances only.** `packages/stats` works out the distances, so the surface never carries the league.
- **The saved copy takes them from ESPN.** NBA.com refused us. ESPN counted the same number of games for every team that day. `teamAveragesSource` in its origin names ESPN, and the answer does too.

## Consequences

- A shape shows a team's place in the league, not the size of a gap: twice as far out is not twice as many.
- The same averages draw another shape once the league's best or lowest team changes.
