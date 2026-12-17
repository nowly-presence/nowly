# UI (design system)

## Rules

- Styling-only primitives: one component per file, no business logic, no `chrome.*`, no i18n (labels are props). Imports only `ui` and third-party packages.
- Check existing files before adding one. Style only with `tokens.css` tokens, never raw hex. Variants go in a `Record<Variant, string>` map (see `button.tsx`), never call-site `className` overrides.
- Clickable `Row` is `div role="button"` (it hosts interactive content). `SwitchRow` is a `<label htmlFor>`.
- `MultiStepSheet`: the caller owns values, validation, async work and navigation. Changing steps never submits.
- `Field` shares ids through context: form controls take their aria attributes from it.
- `Sheet` keeps `onClose` in a ref so a re-render never steals input focus.
- `SortableList` never starts a drag over buttons, links or inputs.
- `MenuButton` keeps focus in the field that opened it.
- `LocaleFlag` copies `@nowly/ui` flags; the extension does not depend on `@nowly/ui`.
- Never edit `streaming-text.tsx`.
- Season and theme packages override tokens only. Keep text contrast at least 4.5:1 on `--neutral` and `--surface`, and `--neutral` on `--primary`.
