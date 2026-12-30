import { defineConfig } from 'vite-plus'

const GENERATED = [
  '**/dist/**',
  '**/coverage/**',
  '**/.output/**',
  '**/.nitro/**',
  '**/.tanstack/**',
  'packages/client/src/routeTree.gen.ts',
]

/** One toolchain for the whole workspace: format, lint, types, tasks. */
export default defineConfig({
  fmt: {
    semi: false,
    singleQuote: true,
    trailingComma: 'all',
    printWidth: 80,
    sortImports: {},
    sortTailwindcss: {
      stylesheet: './packages/client/src/styles.css',
      functions: ['clsx', 'cn', 'cva'],
    },
    ignorePatterns: [
      ...GENERATED,
      '**/*.yml',
      '**/*.yaml',
      '.claude/**',
      'packages/client/public/**',
    ],
  },
  test: {
    name: 'tooling',
    environment: 'node',
    include: ['scripts/**/*.test.ts'],
  },
  staged: {
    '*': 'vp check --fix',
    '.github/**/*.{yml,yaml}': 'scripts/lint-actions.sh',
  },
  lint: {
    ignorePatterns: [...GENERATED, '.claude/**'],
    options: { typeAware: true, typeCheck: true },
    plugins: ['typescript', 'import', 'unicorn'],
    jsPlugins: [
      { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' },
      { name: 'hoopside', specifier: './scripts/no-comments.ts' },
    ],
    categories: {
      correctness: 'error',
      suspicious: 'error',
      perf: 'error',
    },
    rules: {
      'hoopside/no-comments': 'error',
      'vite-plus/prefer-vite-plus-imports': 'error',
      'typescript/ban-ts-comment': 'error',
      'typescript/consistent-type-imports': 'error',
      'typescript/method-signature-style': ['error', 'property'],
      'typescript/no-inferrable-types': 'error',
      'typescript/no-namespace': 'error',
      'typescript/no-unsafe-function-type': 'error',
      'typescript/prefer-for-of': 'error',
      'import/consistent-type-specifier-style': ['error', 'prefer-top-level'],
      'import/first': 'error',
      'import/newline-after-import': 'error',
      'import/no-commonjs': 'error',
      'import/no-duplicates': 'error',
      'import/no-default-export': 'error',
      'no-case-declarations': 'error',
      'no-fallthrough': 'error',
      'no-regex-spaces': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'unicorn/prefer-node-protocol': 'error',

      'typescript/no-unsafe-type-assertion': 'off',
      'no-await-in-loop': 'off',
      'no-underscore-dangle': 'off',
      'unicorn/prefer-set-has': 'off',
    },
    overrides: [
      {
        files: [
          '**/*.config.{ts,mts,js,mjs}',
          '.dependency-cruiser.mjs',
          'scripts/no-comments.ts',
        ],
        rules: { 'import/no-default-export': 'off' },
      },
      {
        files: ['packages/client/**/*.{ts,tsx}'],
        plugins: ['typescript', 'import', 'unicorn', 'react', 'jsx-a11y'],
        env: { browser: true },
        rules: {
          'react/react-in-jsx-scope': 'off',
          'typescript/consistent-return': 'off',
          'react/incompatible-library': 'warn',
          'react/no-array-index-key': 'warn',
        },
      },
      {
        files: ['packages/client/src/components/ui/**'],
        rules: {
          'react/no-array-index-key': 'off',
          'jsx-a11y/heading-has-content': 'off',
        },
      },
      {
        files: ['**/test/**/*.{ts,tsx}', '**/*.test.{ts,tsx}'],
        plugins: ['typescript', 'import', 'unicorn', 'vitest'],
        rules: {
          'vitest/require-mock-type-parameters': 'off',
          'typescript/no-misused-spread': 'off',
        },
      },
    ],
  },
})
