const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash'

/** Which model answers: Gemini, or the scripted demo model. */
export interface AgentConfig {
  mode: 'gemini' | 'demo'
  geminiModel: string
  apiKey?: string
}

/** Settings from the environment (`packages/client/.env` on your machine). */
export function readConfig(
  env: Record<string, string | undefined> = process.env,
): AgentConfig {
  const apiKey = env.GOOGLE_API_KEY?.trim() || env.GEMINI_API_KEY?.trim()
  return {
    mode: apiKey ? 'gemini' : 'demo',
    geminiModel: env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
    ...(apiKey ? { apiKey } : {}),
  }
}
