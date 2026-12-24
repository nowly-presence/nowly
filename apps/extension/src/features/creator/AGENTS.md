# Creator

Product design and back-end contract: `apps/extension/docs/presence-creator/`. Generator rules: `packages/presence-creator/AGENTS.md`.

## How to

Change what the generator produces:

1. Edit `creator-codegen.ts` or `creator-files.ts` in `packages/presence-creator`.
2. Apply the same change to the live test (`shared/creator/creator-dom.ts`), the preview and the local run (`creator-runtime.ts`): all must give the same values as the published presence.
3. Update `packages/presence-creator/src/creator.test.ts`.
4. Check the output against the real SDK: generate `creator-fixtures.ts` into a copy of the presences repo, then run its `tsc`, locale validation and metadata schema.

Add a field:

1. Add it to `CreatorDraft` and its default in `createDraft`.
2. Upgrade older drafts in `normalizeDraft` and older definitions in `parseCreatorDefinition`.
3. Add validation codes in `creator-validation.ts`, their keys in `issue-list.tsx` and in every locale file of `messages/creator/submit/`.

Add a step: add it to `CREATOR_STEPS`, give it an entry in `STEP_META` and a component in `steps/`.

Change conditions: change the preview and generator pairs together (`evaluateCondition` with `conditionExpression`, `conditionHolds` with `conditionRuleExpression`).

Add a name the generator declares: add it to `RESERVED_NAMES`.

Rename an element: go through `renameVariable`, it rewrites the `{name}` tokens.

Reorder or move pages: go through `arrangePages` / `moveInPageTree`. `draft.pages` is the single matching order and catch-all pages stay last.

## Rules

- Edits in a page or a sheet work on a staged copy and reach the draft only on Save or confirm.
- Destructive actions on non-empty data (page, saved condition, unused elements on send) ask first.
- "Back" in the wizard is history based. It never means "previous step".
- Selectors never depend on the text they read (`creator-selector.ts`): it changes from one video to the next.
- The author comes only from the account. A draft editing a published presence keeps its name and author and sends `baseRevision`.
- Text previews are computed with `applyTextSteps`, never hard coded. Block UI comes from `components/shared/block-stack.tsx`.
- The content script is missing in tabs opened before the extension: handle `UNREACHABLE`.

## Never

- Execute generated or stored code. A local run registers the packaged `creator-runtime.js` with JSON data. Signature verification is skipped on that branch only, and `installPresence` rejects the `creator` source.
- Let a creator slug reach Nowly or a web page: filter with `isCreatorSlug`.
- Run a local draft while the store presence of the same slug is installed. `shared/creator/creator-lifecycle.ts` is the single rule.
- Put `draft.test` in the definition, or send URLs or read values in `testReport`.
- Sync drafts carrying `draft.review`.

## Preview

Signed out unless `?account=in`. Picking and extraction are mocked in `preview/mock-creator.ts`.
