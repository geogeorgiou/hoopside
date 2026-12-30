/**
 * Import boundaries between the workspace packages and inside the client.
 * Run with `pnpm lint:boundaries`.
 *
 * Layer rules apply to source files; tests may reach across them to build
 * fixtures, but still have to resolve and stay acyclic.
 *
 * @type {import('dependency-cruiser').IConfiguration}
 */

const TESTS = '(^packages/[^/]+/test/|\\.test\\.tsx?$)'
const CLIENT = '^packages/client/src/'

/** A layer rule: ignores tests on the importing side. */
const layer = (rule) => ({
  severity: 'error',
  ...rule,
  from: { ...rule.from, pathNot: [rule.from.pathNot, TESTS].filter(Boolean) },
})

export default {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment:
        'Cycles make modules impossible to understand or test on their own. Break the cycle by moving the shared piece down a layer (for a route, read it with getRouteApi instead of importing Route).',
      from: {},
      to: {
        circular: true,
        viaNot: '^packages/client/src/routeTree\\.gen\\.ts$',
      },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment:
        "This import doesn't resolve to a file. Fix the path, or add the package to package.json.",
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'no-non-package-json',
      severity: 'error',
      comment:
        "This module depends on an npm package that isn't in its package.json, so it only works by accident of hoisting. Add it to the package's dependencies.",
      from: {},
      to: { dependencyTypes: ['npm-no-pkg', 'npm-unknown'] },
    },
    {
      name: 'no-duplicate-dep-types',
      severity: 'error',
      comment:
        'This package is listed in more than one dependency section of package.json. Keep it in one.',
      from: {},
      to: {
        moreThanOneDependencyType: true,
        dependencyTypesNot: ['type-only'],
      },
    },

    layer({
      name: 'league-is-a-leaf',
      comment: 'The league is facts: it knows no ranking, surface or UI.',
      from: { path: '^packages/league/src/' },
      to: { path: '^packages/(?!league/)' },
    }),
    layer({
      name: 'stats-only-uses-league',
      comment: 'Stats are pure questions over the league, and nothing more.',
      from: { path: '^packages/stats/src/' },
      to: { path: '^packages/(?!(league|stats)/)' },
    }),
    layer({
      name: 'espn-only-uses-league',
      comment:
        'espn turns ESPN’s answers into the league, and knows nothing of what is done with it.',
      from: { path: '^packages/espn/src/' },
      to: { path: '^packages/(?!(league|espn)/)' },
    }),
    layer({
      name: 'espn-only-on-the-server',
      comment:
        'The daily league lives in the web server’s memory. Only src/server may import espn; everything else is handed a league.',
      from: { pathNot: `(^packages/espn/|${CLIENT}server/)` },
      to: { path: '^packages/espn/' },
    }),
    layer({
      name: 'surfaces-is-a-leaf',
      comment:
        'surfaces is the A2UI contract between agent and client: schemas and a builder, free of React and of the league.',
      from: { path: '^packages/surfaces/src/' },
      to: { path: '^(packages/(?!surfaces/)|.*node_modules/react)' },
    }),
    layer({
      name: 'agent-has-no-ui',
      comment:
        'The agent describes surfaces as data. How they look is up to the client.',
      from: { path: '^packages/agent/src/' },
      to: { path: '^(packages/client/|.*node_modules/react)' },
    }),
    layer({
      name: 'nothing-imports-client',
      comment: 'The client is an entry point, not a library.',
      from: { pathNot: '^packages/client/' },
      to: { path: '^packages/client/' },
    }),
    layer({
      name: 'agent-only-on-the-server',
      comment:
        'The agent holds the API key and all of Google ADK. Only src/server may import it, so it never lands in the browser bundle.',
      from: { pathNot: `(^packages/agent/|${CLIENT}server/)` },
      to: { path: '^packages/agent/' },
    }),
    layer({
      name: 'public-entries-only',
      comment:
        'Import another package through its package.json exports (src/index.ts), never a file inside it.',
      from: { path: '^packages/([^/]+)/' },
      to: {
        path: '^packages/[^/]+/',
        pathNot: ['^packages/$1/', '^packages/[^/]+/src/index\\.ts$'],
      },
    }),

    layer({
      name: 'nothing-imports-routes',
      comment:
        'Routes sit on top: features read their route with getRouteApi, so only the route tree imports route files.',
      from: {
        path: CLIENT,
        pathNot: `${CLIENT}(routes/|routeTree\\.gen\\.ts$)`,
      },
      to: { path: `${CLIENT}routes/` },
    }),
    layer({
      name: 'ui-is-a-leaf',
      comment:
        'components/ui holds the shadcn primitives, restyled for HoopSide: they import no app code.',
      from: { path: `${CLIENT}components/ui/` },
      to: { path: `(${CLIENT}(?!components/ui/)|^packages/(?!client/))` },
    }),
    layer({
      name: 'features-below-shell-components',
      comment:
        'Shell components (header, score strip) compose features; features use components/ui and never reach up into the shell.',
      from: { path: `${CLIENT}features/` },
      to: {
        path: `${CLIENT}components/`,
        pathNot: `${CLIENT}components/ui/`,
      },
    }),

    layer({
      name: 'agent-feature-is-the-base',
      comment:
        'features/agent is the connection to the agent (provider, asking); it builds on no other feature.',
      from: { path: `${CLIENT}features/agent/` },
      to: { path: `${CLIENT}features/(?!agent/)` },
    }),
    layer({
      name: 'league-feature-is-plain',
      comment:
        'features/league draws teams and scores for every screen, so it knows no screen and no agent.',
      from: { path: `${CLIENT}features/league/` },
      to: { path: `${CLIENT}features/(?!league/)` },
    }),
    layer({
      name: 'screens-are-independent',
      comment: 'The Scores and Agent screens never share code directly.',
      from: { path: `${CLIENT}features/(scores|chat|surfaces)/` },
      to: {
        path: `${CLIENT}features/(scores|chat)/`,
        pathNot: `${CLIENT}features/$1/`,
      },
    }),
    layer({
      name: 'scores-never-uses-surfaces',
      comment:
        'Only the chat draws surfaces; the Scores screen is plain React.',
      from: { path: `${CLIENT}features/scores/` },
      to: { path: `${CLIENT}features/surfaces/` },
    }),
    layer({
      name: 'pages-only-from-routes',
      comment:
        "A feature's pages/ are mounted by its routes; other code uses the feature's components and hooks instead.",
      from: { path: CLIENT, pathNot: `${CLIENT}routes/` },
      to: { path: `${CLIENT}features/[^/]+/pages/` },
    }),
    layer({
      name: 'server-only-from-routes',
      comment:
        'src/server runs CopilotKit’s runtime and loads the league. Only API routes may import it, and routes/-league.ts, whose server function hands pages the league, so it never lands in the browser bundle.',
      from: {
        path: CLIENT,
        pathNot: `${CLIENT}(server/|routes/api/|routes/-league\\.ts$)`,
      },
      to: { path: `${CLIENT}server/` },
    }),
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: {
      path: '(^|/)(dist|coverage|\\.output|\\.tanstack|\\.nitro|test-results|playwright-report)/',
    },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'packages/client/tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['types', 'import', 'default'],
      mainFields: ['types', 'module', 'main'],
      extensions: ['.ts', '.tsx', '.mts', '.js', '.mjs', '.json'],
    },
  },
}
