import { expect, it } from 'vite-plus/test'

import { readConfig } from '../../src'

it('runs on the demo model until there is a key', () => {
  expect(readConfig({}).mode).toBe('demo')
  expect(readConfig({ GOOGLE_API_KEY: ' ' }).mode).toBe('demo')
  expect(readConfig({ GOOGLE_API_KEY: 'key' })).toMatchObject({
    mode: 'gemini',
    apiKey: 'key',
  })
})

it('takes the model from the environment', () => {
  expect(readConfig({ GEMINI_MODEL: 'gemini-x' }).geminiModel).toBe('gemini-x')
})
