import {
  CopilotRuntime,
  InMemoryAgentRunner,
  createCopilotRuntimeHandler,
} from '@copilotkit/runtime/v2'
import { HoopSideAgent } from '@hoopside/agent'

import { AGENT_ID, RUNTIME_PATH } from '@/features/agent/constants'

import { loadLeague } from './league'

/**
 * CopilotKit's runtime: the browser talks to it, and it runs the agent right
 * here. `a2ui` applies the middleware that spots `a2ui_operations` in a tool
 * result and passes them on as a surface. The agent designs its own surfaces,
 * so no `render_a2ui` tool is injected.
 */
const runtime = new CopilotRuntime({
  agents: { [AGENT_ID]: new HoopSideAgent(loadLeague) },
  runner: new InMemoryAgentRunner(),
  a2ui: { injectA2UITool: false },
})

export const handleCopilotRequest = createCopilotRuntimeHandler({
  runtime,
  basePath: RUNTIME_PATH,
})
