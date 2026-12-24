# @nowly/locales

`SUPPORTED_LOCALES` (`src/index.ts`) is the source of truth. Check: `pnpm --filter @nowly/locales typecheck`.

## Add or change a string

Open only `messages/<app>/<feature>/` (web folders are named after `apps/web/features`; `presencePage` is in `library/`, `pages` and `metadata` in `seo/`) and edit its 11 files. A new folder or locale file needs `pnpm --filter @nowly/locales gen`; a namespace lives in exactly one folder. Never edit `src/catalogs-*.ts` by hand.

## Add a locale

1. `src/codes.ts`: add the long and short codes to `localeCodes`.
2. Add `<locale>.json` to every `messages/<app>/<feature>/`, then run `pnpm --filter @nowly/locales gen`.
3. Extension: add `<short>.json` to every `apps/extension/messages/**` feature folder, run `pnpm --filter @nowly/extension gen`, register `messages/<short>` in `src/hooks/i18n-provider.tsx` and add its display name to `LOCALE_NAMES` in `apps/extension/src/shared/locales.ts`.
4. `packages/ui`: `localeLabelKey` (`locale-selector.tsx`), the language name in the shared `footer` namespace, and a case in `otherFlags` (`locale-flag.tsx`) if it needs a custom flag.
5. Optional content (falls back to `en-US`): `packages/changelog/content/*/<locale>.mdx`, docs `content/**/<locale>.mdx`.

## Rules

- Add new strings in all 11 locales, including the `staff` namespace. Some old keys exist only in `en-US` and `fr-FR` and fall back to English.
- `messages/shared` owns navbar, footer, theme and store strings; app catalogs never duplicate those namespaces. App catalogs merge recursively over English and replace arrays whole.
- Apps call `createRequestConfig` with `loadWebMessages` or `loadDocsMessages` imported from their direct subpath, so one app never loads the other's catalog.
- Dynamic imports only as lazy loader functions with literal paths in the catalog registries, never eagerly created promises.
- App `i18n/{routing,navigation}.ts` and `proxy.ts` stay thin re-exports. A proxy imports then default-exports (`import { appProxy } from "@nowly/locales/proxy"; export default appProxy;`), never `export { appProxy as default }` (breaks Next), and exports its own `config` matcher.
- `Can't resolve '@nowly/locales'` in dev: `pnpm install`, check the app's `transpilePackages`, delete `apps/<app>/.next`, restart.
