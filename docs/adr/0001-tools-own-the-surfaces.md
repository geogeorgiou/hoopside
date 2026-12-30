# 1. The agent's tools own its surfaces

## Status

Accepted

## Context

A2UI lets a model write interface descriptions itself, or lets code write them and leaves the model to choose which one to show. CopilotKit supports both: it can inject a `render_a2ui` tool, or pick `a2ui_operations` out of any tool result.

An answer has scores and averages on screen. A model that writes the surface also writes those numbers.

## Decision

Code builds every surface (`packages/agent/src/surfaces.ts`), its headline included. The model picks a tool and its arguments. `injectA2UITool` stays off.

## Consequences

- Nothing on a surface can be made up, and it costs no output tokens.
- Surfaces are ordinary functions, so they are tested without a model.
- The agent can't invent a layout nobody wrote. The model's own sentence under a surface is still the model's: its instructions limit it to what the tool returned.
