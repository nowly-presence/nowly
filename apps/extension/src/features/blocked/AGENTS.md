# Blocked version screen

## Rules

- `blocked-view.tsx` replaces the whole app (`block-gate.tsx`, inside every provider) when `state.extensionBlock.blocked` is true.
- Visual only: never stop the background because of it. The message is the team's text for the UI locale, English fallback (`extensionBlockMessage`).
- Preview: `?blocked=1` (with `theme=dark`, `season=winter`, `lang=fr`).
