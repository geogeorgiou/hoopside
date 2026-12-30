import { RuleTester } from 'vite-plus/lint/plugins-dev'
import { describe, it } from 'vite-plus/test'

import { noComments } from './no-comments.ts'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: { parserOptions: { lang: 'tsx' } },
})

const comment = [{ messageId: 'comment' }]
const misplaced = [{ messageId: 'misplaced' }]

tester.run('no-comments', noComments, {
  valid: [
    'const url = "https://example.com"',
    '#!/usr/bin/env node\nrun()',
    '/** Doc. */\nexport const a = 1',
    '/** Doc. */\nexport default {}',
    '/** Doc. */\nfunction a() {}',
    '/** Doc. */\ntype A = string',
    'interface A {\n  /** Doc. */\n  a: string\n}',
    'class A {\n  /** Doc. */\n  override a() {}\n}',
    'const a = {\n  /** Doc. */\n  b: 1,\n}',
  ],
  invalid: [
    { code: '// Note.\nconst a = 1', errors: comment },
    { code: 'const a = 1 // Note.', errors: comment },
    { code: '/* Note. */\nconst a = 1', errors: comment },
    { code: '// @ts-expect-error\nconst a: string = 1', errors: comment },
    { code: 'const a = <p>{/* Note. */}</p>', errors: comment },
    { code: 'const a = <p>{/** Note. */}</p>', errors: misplaced },
    { code: '/** Note. */\nrun()', errors: misplaced },
    { code: 'const a = 1\n/** Note. */', errors: misplaced },
    {
      code: '/** Note. */\n/** Doc. */\nconst a = 1',
      errors: misplaced,
    },
  ],
})
