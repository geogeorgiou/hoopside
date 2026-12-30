# 2. The agent runs inside the web server

## Status

Accepted

## Context

OrderBot Bistro, which this repo's structure follows, runs its ADK agent as a Python service beside the web app. That takes two runtimes, two deployments, and a surface contract written once in Python and once in TypeScript.

Google ADK has a TypeScript version. The AG-UI package for it on npm (`@ag-ui/adk`) is only a client for an agent served elsewhere.

## Decision

The agent is a TypeScript package. `HoopSideAgent` extends AG-UI's `AbstractAgent` and runs ADK in the same process, and CopilotKit's runtime calls it directly. Each run starts a new ADK session from the messages AG-UI sends along.

## Consequences

- One language, one deployment, and one surface contract that the compiler checks.
- We maintain the translation from ADK events to AG-UI events (`hoopside-agent.ts`).
- The server bundle holds all of ADK. API routes load it on first use, so pages render without it.
- ADK wants Zod 4 and CopilotKit wants Zod 3. The agent's tools import `zod4`, an alias, and the client build bundles Zod so each side keeps its own.
- If the agent ever needs to scale alone, serve `HoopSideAgent` over HTTP and give the runtime an `HttpAgent`.
