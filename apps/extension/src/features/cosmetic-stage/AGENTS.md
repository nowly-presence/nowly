# Downloaded cosmetics

Engine for cosmetic packages. Cosmetics are written and published with the cosmetics kit (`packages/cosmetics`, its own repository). API: `apps/api/src/features/cosmetics/AGENTS.md`.

## Flow

- `background/services/cosmetics.ts` asks the API for key states, claims, current gifts and decors, and the account locker. It keeps a package only after checking its SHA-256 and its ECDSA signature (`verifySignedPayload`, same key as presence releases). Storage keys: `cosmeticPackages`, `cosmeticPackageVersions`, `cosmeticLocker` (claims with their receipts), `cosmeticDecors`, `cosmeticGifts`, `equippedPackages`, `cosmeticVisits`, `cosmeticVariants`, `cosmeticPackageVersions`, `cosmeticPackageHashes`. Logic shared with the UI is in `shared/cosmetic-locker.ts` (tested).
- Redeem codes: the locker has an "Enter a code" button (`features/locker/redeem-sheet.tsx`, a sheet with one input that uppercases and groups the code as `XXXX-XXXX-XXXX-XXXX`) that sends `COSMETIC_REDEEM`; `redeemCode` (background) calls `POST /cosmetics/redeem` with the sync token, installs the packages like a claim and stores them under the key `redeem-<item id>` (the same key the API uses), so the locker updates by itself. Every refusal is one `INVALID_CODE` message, `RATE_LIMITED` (429) has its own, and without a sync token the sheet shows the sign-in button (`AccountConnectButton`). The code is never logged or stored. In the preview (signed in with `?account=in`) a code starting with `NOWLY` succeeds with two kit cosmetics, one starting with `SLOW` answers 429, anything else is invalid.
- A stored package is kept only while both its version and its `sha256` match the offer (`isPackageCurrent`, `shared/cosmetic-locker.ts`): staff can replace an unreleased cosmetic in place with the same version and a new hash, and entries stored before hashes were recorded are downloaded once more. Sha and signature are always verified.
- Variants: a manifest may list up to 12 `variants` (id, localized name, swatch `color`, `variables`). Owning the cosmetic gives all of them. The choice is stored per slug in `cosmeticVariants` (device only, not synced; picking the chosen one again clears it, an unknown id means the default look) and applied in `readEquippedPackages` (`withVariant`) by appending `:root:root:root{--var:value}` to the package stylesheet, which beats the `:root.dark` rules of the sheet. The sandbox palette reads computed values of the manifest `variables` list, so it follows the variant without extra code; variables outside that list only restyle the CSS. Swatches are `components/shared/variant-swatches.tsx`, shown under each locker card and in the advent reward sheet; picking one equips the cosmetic if it is not.
- `hooks/cosmetics-provider.tsx` exposes owned items, opened keys, equipped ids and `claim`. Signed in, it syncs the locker on open (receipts are imported first).
- `cosmetic-styles.tsx` applies each package stylesheet to the real interface and mounts the neon filter (`#cos-neon`) when a sheet uses it.
- `stage-frame.tsx` mounts one isolated frame per layer (`back`, `front`) inside the app root, under modals. It sends a scene snapshot every frame (hook positions are re-read every 300 ms, and on the next frame after any scroll; the canvas still trails a scroll by a frame or two, so anything that must stick to a scrolling element, like card snow, is package CSS on the hook (snow uses `::before`, `holo` uses `::after`, so a `card` element must use neither pseudo-element itself and must not clip its overflow); rects are narrowed to their scrolling ancestors, so a card outside a carousel gets none) and turns the returned zones into real buttons whose position and look are pinned with inline `!important`. A frame silent for 5 seconds or navigated a second time is removed; a package whose start never completes three times in a row is skipped until it changes (`lib/cosmetics/crash-guard.ts`). Nothing runs with reduced motion. A start counts as healthy after 4 seconds or as soon as the frame is torn down (a package change in a live panel), and every extension install or update clears the counters (`onInstalled` in `background/services/lifecycle.ts`): closing the panel quickly a few times used to skip every scripted cosmetic for good, leaving only the CSS (theme colours, no background).
- Stacking: back frame `-10`, front frame `35`, zones `36`, dock `40`, modals and sheets `50`. The dock must stay above the front frame (snow piles must never cover the navigation); keep it below `50`.
- Frames are pinned to `color-scheme: light`, like the sandbox page. The side panel declares `light dark`: when an iframe's colour scheme differs from its document's, Chromium paints the frame opaque, so `normal` turned the front layer into a white sheet over the whole panel on dark systems.
- `sandbox/` runs inside the frame: `runtime.ts` is the library (types in `@nowly/shared/cosmetic-library`), `main.ts` the canvas loop; previews (`components/shared/package-preview.tsx`) show the package's `preview.png`, a real capture made by `pnpm cosmetic preview` in the kit (`scripts/capture-previews.ts`): a 16:10 locker-style showcase composed by `scripts/preview-showcase.ts` on a dark stage coloured with the panel tokens, never the interface. Companions: the model alone, centred at one size, captured on a transparent page with the interface faded out but still laid out. Styles that restyle one hook (`focus` in `SCENES`): that element alone. Everything else (themes, ambiences, effects, decors) is a voxel object, never the interface: `scripts/preview-object.ts` writes a temporary companion package to `dist/` that draws the model, and the capture deletes it afterwards. Ambiences, effects and decors use `models/previews/<id>.bbmodel` in the kit; a missing file stops the capture. Themes use `models/paint-pot.bbmodel`, recoloured from the equipped theme tokens: its texture is a grey template and cube name prefixes pick the token (`body_` `--secondary`, `rim_` a pale `--secondary`, `label` `--tertiary`, `accent_` `--tertiary-accent`, `paint_` `--primary`). It imports only `shared/` and `lib/`.
- Seasonal decors are shown only while seasonal themes are on (`useEquippedPackages(seasonal)`).

## Interface hooks

Packages target only `data-cosmetic` attributes and color tokens: `header`, `logo`, `dock`, `card`, `artwork`, `switch`, `button`, `stage-back`, `calendar` (the advent grid, so weather can stop there). `shared/cosmetic-hooks.test.ts` keeps them present. Removing or renaming one breaks published packages. For scene geometry, `card` also matches `main section.rounded-lg` and `main .rounded-lg.border`.

## Firefox

Firefox gets the same isolated page and sandbox CSP as Chromium (`scripts/generate-manifest.ts`), so package scripts run there too. A Firefox that ignores the `sandbox` key loads the frame under the extension CSP: `eval` is refused, the frame stays silent and is removed, and only styles apply. Downloaded scripts may be refused at store review (Mozilla and Chrome forbid remote code); if a review refuses them, turn scripts off for that browser in `cosmetic-stage.tsx` and drop the `sandbox` key from its manifest.

## Preview

`?packages=<id>,<id>` loads packages built by the cosmetics kit (`dist/`) without the API and lists them in the mock locker. `?packages=variant-demo` is a built-in theme with three variants (`preview/mock-cosmetic-variants.ts`). `?dev=1&view=advent&advent=1` shows the calendar any day. The preview frame is not isolated.

## Not verified on a real build

To check in a loaded extension (`build:chrome`): a script setting `location.href` must be removed after its second load, `fetch` must fail, and whether `for (;;) {}` freezes the panel (if the isolated page shares its thread, only the crash guard helps, on the next opening).

## Known gaps

- The isolated page has no Satoshi font: canvas text falls back to a system font.
- Equipped items are not synced to the account; the collection is.

## Tooling for the cosmetics kit

`scripts/assemble-cosmetic.ts`, `build-cosmetics.ts`, `capture-previews.ts` and `publish-cosmetics.ts` (with `cosmetic-source.ts`, which splits `manifest.json` into the shipped package manifest and the publishing data) back the kit's `pnpm cosmetic` commands. They read the folder in `NOWLY_COSMETICS_DIR`.
