# CLAUDE.md

Domain terms live in `GLOSSARY.md`: use them in copy, JSDoc and new names.

- `pnpm check` (format, lint, types, import boundaries) and `pnpm test` must pass.
- No comments in TypeScript, JavaScript or CSS. JSDoc is allowed directly above the
  declaration, class member or property it documents. Lint enforces this in TypeScript
  and JavaScript, and allows no `oxlint-disable`. Exceptions are overrides in
  `vite.config.ts`. A reason that fits nowhere else goes in `docs/constraints.md`.
  YAML may have comments.
- After changing `.github`, `pnpm lint:actions` (zizmor) must pass.
- Scores and averages come from ESPN through `packages/espn`. They are written down in
  two places only: the saved copy in `packages/league/src/data`, and ESPN's recorded
  answers in `packages/espn/test/fixtures`. Never in code, copy or instructions, and no
  dates or weekdays either: read them from the `League`.
- A `League` is passed in, never imported: `useLeague()` in the client, an argument
  everywhere else. Tests use `savedLeague()` and make no network requests.
- After changing what is read from ESPN, `pnpm check:espn` (live) must pass.
- Every A2UI component is declared in `packages/surfaces/src/catalog.ts`, built in
  `packages/agent/src/surfaces.ts` and drawn in
  `packages/client/src/features/surfaces/catalog.tsx`. Change all three together.
- `packages/client/src/components/ui` holds shadcn components restyled for HoopSide.
  Add one with `pnpm dlx shadcn@4 add <name>` from `packages/client`, then strip its
  `dark:` variants: the theme in `src/styles.css` is dark only.
- Import `defineConfig` from `vite-plus` and test helpers from `vite-plus/test`.
- A team is drawn with `TeamBadge`, from `packages/client/public/teams/<code>.svg`.
  No NBA league logo and no photos.
