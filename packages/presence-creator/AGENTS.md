# @nowly/presence-creator

Pure model, validation and code generator of the presence creator, shared by the extension and (later) the API, which regenerates every file from the declarative definition and never trusts the files sent by the client.

## Rules

- No `chrome.*`, DOM access, React or `fflate`. Zip building, DOM reading, selectors and `chrome.storage` stay in `apps/extension/src/shared/creator`.
- Only depends on `@nowly/locales` (types) and `@nowly/shared/discord-app` (the application ID rule, zod free). Types that used to come from the extension (`CreatorCategory`, `CreatorPreviewActivity`, `CreatorAccountUser`) are defined here.
- Consumers import a module by subpath (`@nowly/presence-creator/creator-draft`) or from the barrel.
- The generated output must stay identical for `creator-fixtures.ts`: `creator.test.ts` checks it.

## Checks

`pnpm --filter @nowly/presence-creator typecheck` and `test`, then `pnpm --filter @nowly/extension lint` and `test`.
- A condition is one first test (its own `variableId`, `type`, `operator`, `value`, `valueMax`) plus `extraChecks` (`CreatorConditionCheck`, no actions) joined by one `join` ("and" or "or", no nesting), at most `CONDITION_CHECKS_MAX` tests in all. Preview (`conditionHolds`) and generator (`conditionRuleExpression`, helpers detected over every test) must agree; any test with a removed variable or invalid value skips the whole condition. Old drafts and definitions without the fields read as one test (`normalizeDraft`, schema defaults, `diffDefinitions`) and generate byte-identical code.
- Page address modes `pattern` and `regex` share `creator-path-pattern.ts` (`pathMatcher`): the preview (`matchesPath`) and the generated `pathCheck` must give identical results (tested on a table of paths). The `url` source (`window.location.href`, helper `readPageUrl`) is read locally and only reaches Discord if the author puts it in a text or link.
- Derived variables (`{ kind: "derived", from, steps }`): the text steps live in `creator-text-steps.ts` (limits, validity, preview implementation `applyTextSteps`) and `creator-text-steps-code.ts` (generated helpers `textStep*` and call expressions); the variable graph (order, cycles, depth, image or link root, `resolveVariableValues` used by `valuesByName`) lives in `creator-derived.ts`. A step exists three times (apply, helper source, call parameters): `creator-text-steps.test.ts` runs the generated expression against the preview on a table of inputs and fails when they drift, so add every new step there. Steps never throw and a missing input stays missing; invalid steps are skipped by both sides and reported (`pageVariableInvalid`). Generated helper names start with `textStep` and are reserved in `addVariable`. `isImageVariable` and `isLinkVariable` need the page (a derived variable follows its root source). Old drafts without derived variables generate byte-identical code.
- `creator-schema.ts` (`parseCreatorDefinition`) is the strict server-side schema of a definition and `creator-diff.ts` (`diffDefinitions`) the field-by-field diff used for revision history. Change them together with the API (`apps/api/src/features/presence-submissions`).
