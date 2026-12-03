# Blocked version screen

- `blocked-view.tsx` replaces the whole app (`entrypoints/sidepanel/block-gate.tsx`, inside every provider so light, dark and winter apply) when `state.extensionBlock.blocked` is true. Firefox mobile keeps its `UnavailableView` priority.
- Purely visual: nothing in the background stops. The message is the team's text for the UI locale, English fallback (`extensionBlockMessage`). The Update button opens the store listing (`storeListingUrl`, derived from the reviews URLs).
- Preview: `?blocked=1` (combine with `theme=dark`, `season=winter`, `lang=fr`).
