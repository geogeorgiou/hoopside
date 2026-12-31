# 3. The league comes from ESPN, once a day

## Status

Accepted. How much is loaded was changed by [ADR 4](./0004-the-league-holds-the-whole-season.md), and where it runs by [ADR 6](./0006-hoopside-runs-on-vercel.md).

## Context

HoopSide showed a copy of three days in December, saved by hand. Real scores need a source. NBA.com's own endpoints refuse us (403), and paid feeds need a key and a contract. ESPN's website reads JSON endpoints that need no key, but nobody documents them or promises they will stay.

The screens show finished games only, so nothing changes between one morning and the next.

## Decision

`packages/espn` reads ESPN's endpoints and turns the answers into a `League`, the same type as the saved copy. It runs inside the web server, and only `packages/client/src/server` may import it.

- **Once per league day.** The first visit after 5am in New York loads the last three days with games. The result stays in the server's memory, and everyone reads it. There is no timer and no file.
- **All or nothing.** Zod schemas cover the fields we read, and `leagueSchema` checks the whole. If a request fails or a field is missing, nothing is published: fans keep the older league, or the saved copy, labelled with its date. The next visit after five minutes tries again.
- **Passed, not imported.** The root route loads the league once per page load, and the agent asks for it once per answer. `stats`, `agent` and the screens take it as a value.
- **Words are ours.** Headlines, stories and top games are written by code from the numbers. ESPN's headlines are never republished.

## Consequences

- One load is three scoreboards, one box score per game on the latest day, and three more requests: about fifteen a day, however many fans visit. The first fan of the day waits two or three seconds for it.
- Each server process has its own copy, so this suits one long-lived server. Several would each load once a day, and a serverless host would load on every cold start.
- ESPN can change or close the endpoints without notice. `pnpm check:espn` tells which it was; the site falls back meanwhile. We have not checked ESPN's terms of use.
- ESPN's cache answers the first request in a while with its old copy. At one request a day we would always be a day behind, so each load adds a value to the address that makes it new.
- Standings and averages have no date to ask for: ESPN gives them as they are now. When the first visit of a league day comes while games are being played that evening, they can already count games whose scores show only tomorrow.
- Nobody publishes an MVP market all year. Without one, the league has no MVP race and the card is hidden.
- Out of season there are no games in the last fourteen days, so a load fails and the older league stays.
- Tests and CI use the saved copy (`LEAGUE_SOURCE=saved`) and recorded answers, never the network.
