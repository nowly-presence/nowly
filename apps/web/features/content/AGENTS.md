# Content

Long-form text lives in files, not in the `messages` JSON catalogs (messages ship to the browser on every page).

## How to

- Add or change a guide: `content/guides/<slug>/<locale>.md`. Update every locale file the guide has. Untranslated locales fall back to English.
- Add a presence guide: `content/presences/<slug>/<locale>.md`, no code change.
- Frontmatter: `key: value` lines between `---`, plain strings, quote values starting with a quote. Update `updated` (`YYYY-MM-DD`) when the text changes.
- Add a screenshot: a standalone `![Alt](https://images.nowly.me/guides-screenshots/<guide>/<file>.png "Caption")` line, after the upload, never a placeholder URL. Only HTTPS on `images.nowly.me` or `cdn.nowly.me` render.

## Rules

- Markdown subset only (`lib/markdown.ts`): `##`, `###`, paragraphs, one-level lists, `>` notes, fenced code, tables, bold, inline code, links. MDX, raw HTML and `####` are skipped.
- French: write normal spaces; no-break spaces are added automatically.
- Describe only what the product does. Check labels against `apps/extension/messages/**/<lang>.json` and settings against the presences repository. Use each language's exact UI labels, in bold.
- No em or en dashes.
- Custom activity screenshots come from the English development preview with simulated data: say so.
