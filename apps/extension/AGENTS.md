# Nowly extension

MV3 side-panel extension for Chromium and Firefox.

## Commands

- `pnpm --filter @nowly/extension lint` (tsc), `test` (vitest), `preview` (mocked runtime on http://127.0.0.1:5173; feature `AGENTS.md` files list their preview query params).
- Never run builds unless the user asks: they handle local builds. `build` makes the store builds, `build:chrome` a lean canary, `build:chrome --bundled` a canary with the local presences from `packages/presences/dist`. Real check: load `dist/chrome` unpacked.
- Guide screenshots: `NOWLY_PREVIEW_CHANNEL=stable pnpm --filter @nowly/extension preview` with `?lang=en&season=none` (stable branding, mocked runtime).

## Structure

- Dependency direction: `entrypoints` > `features` > `components/shared` > `ui`; features and components may use `hooks`, `lib` and `shared`. A feature never imports another feature: move shared UI to `components/shared` and shared logic to `lib` or `hooks`. `ui` imports only `ui` and third-party packages.
- The UI reaches the background only through `sendMessage` (`lib/messages.ts`) and `useExtensionState`; from `background/` it may import only types (`router/contracts.ts`, `storage/*.store.ts`). `background/` and `content/` never import UI code.
- New screen: `features/<name>/<name>-view.tsx`, registered as a tab in `entrypoints/sidepanel/app.tsx` or as a `Route` in `hooks/navigation-provider.tsx`. App-wide overlays mount once at the end of `app.tsx`.
- New background capability: see `src/background/AGENTS.md`. Logic shared by background and UI goes in `shared/`.
- Check `ui/` before writing a primitive; never re-create a button, row, select, sheet or chip locally. Split files past about 200 lines or mixed responsibilities.
- The presence creator (`features/creator`, pure generator in `packages/presence-creator`, DOM and storage helpers in `shared/creator`, picker in `content/creator-picker.ts`) has its own `AGENTS.md`; product design and back-end contract live in `docs/presence-creator/`.
- Screen headers go through `ScreenTitle`: no box, a fade from the card fill to transparent (`bg-linear-to-b from-surface to-transparent`) with a 1px border gradient from `border-line` at the bottom to transparent at the top (masked `before:` layer). Title, subtitle, then the optional action (a normal primary `sm` button, left aligned) on its own row under the text, never beside it, so no panel width reflows the title; extra content such as the library search goes in `children`, inside the header. Screen content stays in a centred `max-w-xl` column.
- The animated background (`features/layout/app-backdrop.tsx`, off unless `settings.backgroundAnimation === true`) sits behind transparent layers: screens add no opaque full-screen background. Its strength is `--backdrop-intensity` in `ui/tokens.css`. Sticky bars use `bg-bar` (same file), the tone of the header cards.
- Announce a feature to existing users with `<FeatureReveal id version text hint?>` (`components/shared/feature-reveal.tsx`): shown once per id, only on the release line of `version`, after onboarding.

## Code rules

- Arrow functions only. Strict TypeScript: no `any`, no non-null or `as` casts except at real boundaries (storage reads, JSON, DOM events).
- No comments in source files (TS, TSX, CSS) except tooling directives: knowledge goes in the closest `AGENTS.md`.
- No `utils.ts`, `helpers.ts` or `misc.ts`: name modules after what they do. Name constants instead of magic numbers.
- UI strings: add the `area.name` key to every `messages/*.json` (a missing locale fails the build).
- Never use em dashes, en dashes, spaced hyphens as dashes or middle dots in any text (UI, code, docs, commits). Inline separators use `ui/dot-separator.tsx`.
- Design follows https://nowly.me/design.md: only tokens from `ui/tokens.css`, Satoshi only, no heavy shadows, no saturated secondary colours.

- No staff interface lives in the extension: moderation, publication, announcements and report handling are only on `account.nowly.me/moderation` (`apps/account/features/staff`). The extension only keeps what ordinary users need: their own reports, the presence creator and the blocked version screen.
- Version blocker: the API can mark a version as blocked; the side panel then shows `features/blocked` instead of the app (visual only, see its `AGENTS.md`). Blocks apply from 2.6.3, older versions have no client code for it.

## Seasons and Nolo

- Winter is the only season. `resolveSeason` (`shared/seasonal-themes.ts`, tested) is the single rule: seasonal themes enabled, then the override, then the local date (all of December). There are no special day popups.
- Winter colours are token overrides (`.season-winter` in `ui/tokens.css`). The calendar is described in `features/advent/AGENTS.md`; cosmetics are downloaded packages (`features/cosmetic-stage/AGENTS.md`), and the December snow is the `decor` key set in the admin.
- nowly.me has no seasonal theme and receives nothing about seasons.
- Never edit the byte-for-byte prototype copies: `components/shared/nolo-mascot.tsx`, `nolo-paths.ts`, `src/assets/nolo/` and `ui/streaming-text.tsx`. Costumes wrap Nolo (`CostumedNolo`, `nolo-costume-paths.ts`) and never cover his eyes (nothing below y 76 above them).
- Nolo appears only in feature reveals.

## Account and sync

- One sign-in path: every button that asks the user to connect uses `components/shared/account-connect-button.tsx` (variant, class, label as props, `permission="creator"` for publishing). It sends `START_ACCOUNT_CONNECT`, which opens `account.nowly.me/connect` (`ACCOUNT_BASE_URL`). Never add another connect message, URL or button wired to its own flow; `nowly.me/extension/connect` is legacy and must not be opened by the extension.
- Two Discord links are named apart everywhere: "Discord on this device" (native host, `state.native` and `nativeProfile`) and "Nowly account" (OAuth on nowly.me, `state.account`, `AccountIdentityRow`). The connection page shows the account only when signed in.
- Optional and discreet: no banner, nothing in the onboarding, nothing blocked without an account. The only entry point is Settings, Account and sync.
- Synced: `settings` (only `SYNCED_SETTINGS_KEYS`), store `presences` (`{ slug, enabled, schedule?, installedAt }`), `presenceSettings` and `featureReveals`. Never device-specific settings (`customApiBaseUrl`, `developerMode`, `presencePaused`), local zips, bundled presences, current activity, tabs, URLs or history. Merge rules are pure in `shared/account-sync.ts` (tested); the flow is in `src/background/AGENTS.md`.

## Gotchas

- Canary builds embed the dev manifest key (ID `abbegmindbabanjcabnmcjmamaoffbam`, allow-listed by the native host). Store builds strip it and are pinned to production endpoints; `VITE_*` overrides apply to canary builds only.
- Presence assets: `https://cdn.nowly.me/presences/<slug>/assets/{logo.png,icon.png,thumbnail.jpg}` (`shared/presence-assets.ts`).
- The language sent to Discord is resolved only by `shared/presence-language.ts`, shared by runtime and UI. The global choice only lists locales every installed presence ships (`lib/presence-locales.ts`).
- Publication dates come only from the API (`addedAt` = first publication, `lastUpdated` = latest), normalised in `shared/presence-catalog.ts`. Never substitute local install, cache or CDN dates, or read the API's internal `updatedAt`. Wording: "Published" = `addedAt`, "Last updated" = `lastUpdated` (only when later), "Added on" = local `installedAt`.
- Firefox for Android has no sidebar: the Firefox build sets the toolbar button popup to the side panel page (`registerSidebarToggle`), and `entrypoints/sidepanel/main.tsx` renders only `features/unavailable` when `shared/platform.ts` `isFirefoxMobile()` is true (Firefox build and Android user agent). Preview it with `?platform=android`.
