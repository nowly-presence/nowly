# @nowly/presence-creator

Shared by the extension and the API, which regenerates every file from the definition.

## Checks

`pnpm --filter @nowly/presence-creator typecheck` and `test`, then `pnpm --filter @nowly/extension lint` and `test`.

## Rules

- Pure: no `chrome.*`, DOM, React or `fflate`. Those stay in `apps/extension/src/shared/creator`.
- Only depends on `@nowly/locales` (types) and `@nowly/shared/discord-app`.
- The preview and the generated code must give identical results for the same input.
- Old drafts and definitions that do not use a new feature must generate byte-identical code. `creator.test.ts` checks `creator-fixtures.ts`.
- An invalid or dangling item (removed variable, bad value) is skipped by both preview and generator, and reported by validation.

## How to

- Add a field: update `creator-schema.ts` (strict, server side), `creator-diff.ts`, `normalizeDraft` and `apps/api/src/features/presence-submissions`.
- Add a text step: implement it in `creator-text-steps.ts` (preview) and `creator-text-steps-code.ts` (generated helper and call), then add it to `creator-text-steps.test.ts`, which runs both.
- Change address matching: keep `matchesPath` and `pathCheck` identical.
- Change address variables: keep `readAddressPart`, the generated helpers and the extension's `creator-dom.ts` identical (`creator-address.test.ts`).
- Change conditions: keep `conditionHolds` and `conditionRuleExpression` identical.
- Add an entry point that reads pages: call `withOptionVariables` / `pageWithOptions` first, options are virtual page variables.
- Generate a new helper or identifier: reserve its name in `addVariable`.
