# Layout

## Rules

- Tabs and pushed routes are `Layer`s that stay mounted while hidden, so state survives navigation. `Layer` saves and restores `scrollTop` (Chrome zeroes it on hidden layers) and hides horizontal overflow.
- A dock item takes `wrap` to put a `FeatureReveal` around its tab button, and the dock takes an `action` anchored to a tab.
- When labels do not fit (`compact`), only the active tab shows its label. Its group and button are the only elements allowed to shrink: every icon must stay visible at 360 px, in every locale.
- Sticky bars paint across the whole panel and keep their controls in the `max-w-xl` column.
