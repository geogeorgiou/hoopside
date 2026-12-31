# 6. HoopSide runs on Vercel

## Status

Accepted. Changes the one long-lived server that [ADR 3](./0003-the-league-comes-from-espn-once-a-day.md) assumed.

## Context

HoopSide needs a public address. It renders every page on a server, and the agent runs in that server ([ADR 2](./0002-the-agent-runs-in-the-web-server.md)), so a static host is not enough. Nitro, which builds the server, can build it as a Vercel Function without changes to our code.

Vercel starts and stops instances as it likes, and each has its own memory. The league lives in that memory.

## Decision

- **One function serves everything.** Nitro writes Vercel's build output, routes and cache headers included. `packages/client/vercel.json` only names the framework and pins the install and build commands.
- **Each instance loads its own league.** There is no shared cache. The first fan an instance serves on a league day waits for ESPN.
- **Only Production has the Gemini key.** Previews answer with the demo model, so a pull request can't spend the quota.
- **The firewall limits questions.** The agent has no login, so Vercel limits requests to `/api/copilotkit` per address. The rule lives in Vercel's dashboard.

## Consequences

- ESPN is asked once per instance per league day, not once per league day. Two instances can briefly show leagues loaded at different times.
- ESPN may refuse requests from Vercel's servers. The site then shows the saved copy, labelled with its date.
- CopilotKit keeps running answers in memory too, so a request to stop one can reach an instance that isn't running it. Conversations are safe: the browser sends the messages with every question.
- If cold starts or requests to ESPN become a problem, keep the league in a shared cache, behind the function `createDailyLeague` returns.
