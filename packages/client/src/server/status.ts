import { readConfig } from '@hoopside/agent'

/** Which model answers. Never says anything about the key itself. */
export function agentStatus() {
  return { mode: readConfig().mode }
}
