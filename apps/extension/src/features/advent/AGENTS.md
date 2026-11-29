# Advent calendar, gifts and locker

- The calendar keeps its look and grid in the extension (`calendar-layout.ts`, tested, 24 doors on a 4 by 8 board, `ui/cosmetics.css`). Door N carries the key `adventKey(year, N)` (`avent-2026-01`); the reward behind each key is chosen in the admin. Never put a reward, a day rule or a date check here: the door is ready only when the API says its key is `open` (`use-door-states.ts`), and a locked door does nothing on click.
- A click claims the key. The reward is revealed (`gift-reveal.tsx`) only after the API accepted the claim and the package was verified. `SIGN_IN_REQUIRED` shows `account-connect-button.tsx`; `NOT_OPEN` refreshes the states.
- `offered-gift.tsx` offers open `gift` keys once each, on opening; closing it marks the key seen.
- `features/locker` lists owned cosmetics by slot; previews are the package captures (`preview.png`). Only one theme and one ambience are equipped at a time.
- The season tab (`shared/season-tab.ts`, tested) shows the calendar in December, then the locker for owners. `settings.adventTab` false hides it; canary builds with developer mode show the calendar all year.
- The gift box model (`assets/models/gift.bbmodel`) carries one texture per calendar paper, in the order of the `adv-paper-<n>` classes: change both together.
