# Constraints

Reasons the code can't carry itself, because lint allows no comments beyond JSDoc.

- **CopilotKit's surface wrappers** (`.surface-host` in `packages/client/src/styles.css`). CopilotKit wraps a surface in padded flex boxes, and only styles them where its stylesheet happens to be loaded: in development, not in the build. Plain blocks look the same in both, and are as wide as the card.
- **CopilotKit's telemetry** (`packages/client/vite.config.ts`). Its runtime reports anonymous usage unless `COPILOTKIT_TELEMETRY_DISABLED` is set, so the config sets it, and a host has to set it too.
