# Nowly extension

## Commands

- `pnpm --filter @nowly/extension lint` (tsc), `test` (vitest), `preview` (mocked runtime on http://127.0.0.1:5173).
- Never run builds unless the user asks. `build` makes the store builds, `build:chrome` a lean canary, `build:chrome --bundled` a canary with the presences from `packages/presences/dist`. Real check: load `dist/chrome` unpacked.
- Guide screenshots: `NOWLY_PREVIEW_CHANNEL=stable pnpm --filter @nowly/extension preview` with `?lang=en&season=none`.
- Firefox for Android screen: preview with `?platform=android`.

## How to

- Add a screen: `features/<name>/<name>-view.tsx`, registered as a tab in `entrypoints/sidepanel/app.tsx` or as a `Route` in `hooks/navigation-provider.tsx`. App-wide overlays mount once at the end of `app.tsx`.
- Add a background capability: see `src/background/AGENTS.md`. Logic shared by background and UI goes in `shared/`.
- Add a UI string: add the `area.name` key to the 11 files of one `messages/<feature>/` folder (the folder already holding that area; creator ones are under `messages/creator/`). A missing locale fails `lint`. A new folder needs `pnpm --filter @nowly/extension gen`; never edit `messages/*.ts`.
- Add a screen header: use `ScreenTitle`. Content stays in a centred `max-w-xl` column, with no opaque full-screen background (it would hide the animated backdrop). Sticky bars use `bg-bar`.
- Announce a feature to existing users: `<FeatureReveal id version text hint?>`.
- Add a connect button: use `components/shared/account-connect-button.tsx` (`permission="creator"` for publishing). Never add another connect message, URL or flow, and never open `nowly.me/extension/connect`.

## Code

- Dependency direction: `entrypoints` > `features` > `components/shared` > `ui`. A feature never imports another feature. `ui` imports only `ui` and third-party packages.
- The UI reaches the background only through `sendMessage` and `useExtensionState`; from `background/` it imports types only. `background/` and `content/` never import UI code.
- Check `ui/` before writing a primitive. Split files past about 200 lines.
- Arrow functions only. No `any`; no `!` or `as` except at real boundaries (storage, JSON, DOM events).
- No comments in source files (TS, TSX, CSS) except tooling directives. Do not move explanations into `AGENTS.md` instead (see "Writing AGENTS.md" in the root file).
- No `utils.ts`, `helpers.ts` or `misc.ts`. Name constants instead of magic numbers.
- No em dashes, en dashes, spaced hyphens as dashes or middle dots in any text. Inline separators use `ui/dot-separator.tsx`.
- Design follows https://nowly.me/design.md: tokens from `ui/tokens.css` only, Satoshi only, no heavy shadows.

## Never

- Add a staff interface here: it belongs in `apps/account/features/staff`.
- Edit the byte-for-byte prototype copies: `components/shared/nolo-mascot.tsx`, `nolo-paths.ts`, `src/assets/nolo/`, `ui/streaming-text.tsx`. Costumes wrap Nolo and never cover his eyes. Nolo appears only in feature reveals.
- Push the account: no banner, nothing in the onboarding, nothing blocked without an account. The only entry point is Settings, Account and sync.
- Sync anything outside `SYNCED_SETTINGS_KEYS`, store presences, `presenceSettings` and `featureReveals`. Never device settings, local zips, bundled presences, current activity, tabs, URLs or history.
- Mix up the two Discord links: "Discord on this device" is the native host, "Nowly account" is OAuth on nowly.me.
- Show a publication date that does not come from the API (`addedAt`, `lastUpdated`). Never use install, cache or CDN dates, or the API's `updatedAt`.
- Resolve the language sent to Discord anywhere but `shared/presence-language.ts`, or the season anywhere but `resolveSeason`.
- Let `VITE_*` overrides reach store builds: they apply to canary only.
