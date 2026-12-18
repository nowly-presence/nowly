# Downloaded cosmetics

Packages are written and published from `packages/cosmetics` (own repository). API rules: `apps/api/src/features/cosmetics/AGENTS.md`.

## Security

- Keep a package only after checking its SHA-256 and its signature. A stored package is current only while both its version and its `sha256` match the offer (`isPackageCurrent`): staff can replace one in place.
- Package scripts run only in the isolated sandbox frame. Zones they return become buttons with position and look pinned by inline `!important`.
- Never log or store a redeem code.
- Stores may refuse downloaded scripts: if a review does, disable scripts for that browser in `cosmetic-stage.tsx` and drop the `sandbox` key from its manifest.

## Rules

- `data-cosmetic` attributes (`header`, `logo`, `dock`, `card`, `artwork`, `switch`, `button`, `stage-back`, `calendar`) are a public contract: removing or renaming one breaks published packages. No test guards this.
- A `card` element uses neither `::before` nor `::after` and does not clip its overflow: packages use them.
- Stacking: back frame `-10`, front frame `35`, zones `36`, dock `40`, modals and sheets `50`.
- Frames stay pinned to `color-scheme: light`, otherwise Chromium paints them opaque on dark systems.
- Variants are device only and applied through `withVariant`.
- Keep the crash guard reset on extension update and the healthy-on-teardown rule, otherwise closing the panel quickly disables scripted cosmetics for good.
- `sandbox/` imports only `shared/` and `lib/`.

## How to

- Preview a package: `?packages=<id>,<id>` (built by the kit in `dist/`), or `?packages=variant-demo`. Calendar any day: `?dev=1&view=advent&advent=1`. The preview frame is not isolated.
- Preview a redeem: with `?account=in`, a code starting with `NOWLY` succeeds, `SLOW` answers 429.
- Verify isolation: only in a loaded extension (`build:chrome`).
- Kit commands (`pnpm cosmetic ...`) live in `packages/cosmetics/scripts` and reuse `scripts/config.ts` and `scripts/preview.config.ts` of this app, which reads the packages from `NOWLY_COSMETICS_DIR`.
