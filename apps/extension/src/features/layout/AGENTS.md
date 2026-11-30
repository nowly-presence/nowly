# Layout

- Tabs and pushed routes are `Layer`s that stay mounted while hidden so state survives navigation; `Layer` saves and restores `scrollTop` because Chrome zeroes it on hidden layers.
- The dock can take an `action` anchored to a tab (the library passes "Create a presence"): hovering or focusing the dock lifts a primary pill above that tab wherever the layout put it, joined by an SVG neck. It hides 180 ms after the pointer leaves and never shows while a tab is dragged.
- A dock item can take `wrap`, used to put a `FeatureReveal` around a tab button.
- When labels do not fit (`compact`), only the active tab shows its label; its group and button are the only things allowed to shrink, so the label truncates and every icon stays visible at 360 px, even with `Δραστηριότητα`.
- Sticky bars (header, back header, the stuck library search) paint across the whole panel and keep their controls in the `max-w-xl` column. `Layer` hides horizontal overflow so the stuck search can bleed its background.
