<div align="center">

<img src="docs/assets/banner.svg" alt="HoopSide: a basketball on a dark court, next to a chart the agent drew" width="100%" />

# HoopSide

**Basketball scores, and an agent that answers with interfaces.**

Ask who leads the league in assists and you get a chart with a tab for every stat, drawn from data the agent sends as A2UI.

</div>

---

## Overview

HoopSide has two halves: a **Scores** screen, and an **agent** that answers questions about the same games. Both read the same league, loaded from ESPN once a day, so a score on the page and a score in an answer agree.

<img src="docs/assets/architecture.svg" alt="HoopSide architecture: the Scores and Agent screens run in the browser. A question goes from the Agent screen to the CopilotKit runtime at /api/copilotkit, which runs HoopSideAgent in the same server process. The agent uses Google ADK with Gemini or the scripted demo model, which picks a tool. Tools read stats and the league, and build A2UI surfaces that stream back to the Agent screen. The Scores screen reads the same league, which packages/espn loads from ESPN once a day and keeps in the server's memory." width="100%" />

| Part         | What it does                                                                                                                                              | Look at                                                      |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| **Scores**   | The day's games, standings, MVP race and scoring leaders. The day and the game live in the URL, so you can share them.                                    | `packages/client/src/features/scores`                        |
| **Agent**    | Answers a question with a sentence and a surface: a chart, a comparison, a table or score cards. Gemini picks a tool; without a key, the demo model does. | `packages/agent`, `packages/client/src/features/chat`        |
| **Surfaces** | The A2UI contract between the two: what a surface can hold, and the props each piece takes.                                                               | `packages/surfaces`, `packages/client/src/features/surfaces` |
| **League**   | Teams, games and players, with the rankings and comparisons drawn from them. Every finished game of the season, loaded from ESPN once a day.              | `packages/espn`, `packages/league`, `packages/stats`         |

Three ideas worth pointing at:

- **One contract, checked by the compiler.** The catalog in `packages/surfaces` types both the agent that builds a surface and the client that draws it.
- **Code writes the numbers.** The model picks a tool. Headlines, tables and bars come from the league data, so they can't disagree.
- **Surfaces do work on their own.** Tabs are bound to the surface's data model, and buttons are settled in the browser.

## Stack

| Area            | Tools                                                                                                                                                                                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework       | [TanStack Start](https://tanstack.com/start) and [TanStack Router](https://tanstack.com/router) on [React 19](https://react.dev)                                                                                                                         |
| Agent           | [Google ADK](https://google.github.io/adk-docs/) for TypeScript, with [Gemini](https://ai.google.dev) or the demo model                                                                                                                                  |
| Agent to app    | [AG-UI](https://docs.ag-ui.com) streams text, tool calls and results; [A2UI](https://a2ui.org) describes surfaces as data                                                                                                                                |
| Agent in React  | [CopilotKit](https://www.copilotkit.ai), both its runtime and its A2UI renderer                                                                                                                                                                          |
| UI              | [shadcn/ui](https://ui.shadcn.com) on [Radix UI](https://www.radix-ui.com), [Tailwind CSS v4](https://tailwindcss.com), [Lucide](https://lucide.dev) icons                                                                                               |
| Validation      | [Zod](https://zod.dev)                                                                                                                                                                                                                                   |
| Toolchain       | [Vite+](https://viteplus.dev) (`vp`): dev server, build, lint, format, types and tests                                                                                                                                                                   |
| Testing         | [Vitest](https://vitest.dev) through Vite+, [Testing Library](https://testing-library.com), [Playwright](https://playwright.dev)                                                                                                                         |
| Guardrails      | [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) for import boundaries, [zizmor](https://docs.zizmor.sh) for GitHub Actions, [commitlint](https://commitlint.js.org) for [Conventional Commits](https://www.conventionalcommits.org) |
| Package manager | [pnpm](https://pnpm.io) workspaces                                                                                                                                                                                                                       |

## Getting started

You need Node 24 (pinned in `.nvmrc`) and [pnpm](https://pnpm.io/installation).

```sh
pnpm install
pnpm dev         # http://localhost:3000
```

That runs on the **demo model**: scripted understanding through the real pipeline, with no key and no cost. For Gemini:

```sh
cp packages/client/.env.example packages/client/.env   # then add GOOGLE_API_KEY
```

Restart `pnpm dev` afterwards. `GEMINI_MODEL` in the same file picks the model.

Scores come from ESPN and need no key. The first page after 5am in New York loads them, and they stay in the server's memory until the next day. If ESPN can't be reached, the page shows an older league, or the copy saved in the repo, and says how old it is. `LEAGUE_SOURCE=saved` always uses that copy, which works offline. [ADR 3](./docs/adr/0003-the-league-comes-from-espn-once-a-day.md) has the reasons.

## Layout

```
packages/
  league/    the League type, and a saved copy         (leaf)
  stats/     rankings, comparisons, name search        → league
  surfaces/  A2UI component schemas and builder        (leaf)
  espn/      reads the league from ESPN, once a day    → league
  agent/     Google ADK agent, spoken to over AG-UI    → league, stats, surfaces
  client/    TanStack Start app                        → all of them
    src/routes, components, components/ui, features/{agent,league,scores,chat,surfaces}, server
docs/adr/    decisions
docs/assets/ README images
docs/constraints.md  reasons the code can't carry itself
```

`pnpm lint:boundaries` (dependency-cruiser) keeps imports pointing that way. Only `client/src/server` may import the agent and `espn`, so neither ADK, the key nor ESPN's answers can reach the browser.

## Commands

| Command             | Does                                                |
| ------------------- | --------------------------------------------------- |
| `pnpm dev`          | The app, reloading on change                        |
| `pnpm build`        | Production build into `packages/client/.output`     |
| `pnpm start`        | Serves that build                                   |
| `pnpm check`        | `vp check` (format, lint, types), import boundaries |
| `pnpm fix`          | The same, fixing what it can                        |
| `pnpm lint:actions` | zizmor on `.github` (needs `zizmor` and `gh`)       |
| `pnpm test`         | Unit tests in every package, and of the lint rule   |
| `pnpm test:e2e`     | Playwright on the build: demo model, saved league   |
| `pnpm check:espn`   | Asks the real ESPN if its answers still fit         |
| `pnpm ready`        | Check, unit tests, build and end-to-end tests       |

Before the first `pnpm test:e2e`: `pnpm --filter @hoopside/client exec playwright install chromium`.

## Deploy

HoopSide runs on [Vercel](https://vercel.com). [ADR 6](./docs/adr/0006-hoopside-runs-on-vercel.md) has the reasons.

1. Import the repo in Vercel and set **Root Directory** to `packages/client`. `vercel.json` there does the rest.
2. Add the environment variables below before the first deployment. A later change needs a redeployment.
3. In the project's **Firewall**, add a rate limit on paths starting with `/api/copilotkit`: 20 requests a minute per IP address.

| Variable                        | Environments        | Value                                                                  |
| ------------------------------- | ------------------- | ---------------------------------------------------------------------- |
| `GOOGLE_API_KEY`                | Production          | A Gemini key of its own, as a **Secret**. Previews use the demo model. |
| `COPILOTKIT_TELEMETRY_DISABLED` | Production, Preview | `true`. The build sets it for itself only, not for the running server. |

`GEMINI_MODEL` and `LEAGUE_SOURCE` are optional, as they are locally. Never give a variable a `VITE_` prefix: that would ship it to the browser.

## License

[MIT](./LICENSE) © 2026 Georgios Georgiou.

HoopSide is a portfolio project. It isn't affiliated with or endorsed by the NBA, its teams or ESPN. The team logos in `packages/client/public/teams` are trademarks of their owners and aren't covered by the MIT license.
