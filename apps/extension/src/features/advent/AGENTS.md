# Advent calendar, gifts and locker

## Rules

- Never put a reward, a day rule or a date check here: a door is ready only when the API says its key is `open` (`use-door-states.ts`). Door N uses `adventKey(year, N)`.
- Reveal a reward only after the API accepted the claim and the package was verified. `SIGN_IN_REQUIRED` shows `account-connect-button.tsx`; `NOT_OPEN` refreshes the states.
- Only one theme and one ambience are equipped at a time.
- Gift box textures follow the `adv-paper-<n>` class order: change `assets/models/gift.bbmodel` and the classes together.
- `settings.adventTab` false hides the tab. Canary with developer mode shows the calendar all year.
