# Beer Advent

A mobile-first app for a 12-person beer advent calendar.

- **Before the event:** a festive countdown screen.
- **Each day:** a scratch-off card that reveals who gave that day's beer.
- **History:** every day so far, with who gave the beer.

Day N reveals giver #N. Everyone opens the same giver's beer on the same day.
By default, Day 1 is Dec 13, 2026 and Day 12 is Dec 24 (Christmas Eve).

## Set it up

1. **Names:** edit `src/data/participants.ts` and replace the placeholder names.
   The number is the one written on top of each wrapped beer.
2. **Dates:** edit `src/config.ts` (`year`, `startMonth`, `startDay`, `totalDays`).

## Before the event: drop-off and pick-up

The pre-event screen always shows the countdown to Day 1. Below it, it shows one of:

1. **Drop-off:** the deadline and "X of 12 beers dropped off".
2. **Preparing:** once all 12 are dropped off, "All 12 beers are in! Your orders are being prepared."
3. **Ready to pick up:** once the pick-up date arrives, "X of 12 beers picked up".

Set it up by editing:

- `src/config.ts`: `PREP.dropoffDeadline` and `PREP.pickupDate` (`YYYY-MM-DD`).
  Leave `pickupDate` undefined until you know it.
- `src/data/participants.ts`: add `droppedOff: true` and `pickedUp: true` to a
  person's entry as they happen, then push to redeploy.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173/beer-advent/
npm test         # unit tests for the date logic
npm run build    # production build into dist/
```

## Deploy to GitHub Pages

1. Push this repo to GitHub as `beer-advent`. If you use a different repo name,
   change `base` in `vite.config.ts` and the `/beer-advent/` paths in
   `index.html` and `public/manifest.webmanifest`.
2. In the repo, go to **Settings, Pages** and set **Source** to **GitHub Actions**.
3. Push to `main`. The workflow in `.github/workflows/deploy.yml` tests, builds
   and publishes the site at `https://<your-user>.github.io/beer-advent/`.

Share that link with your friends. On a phone, use **Add to Home Screen** to
install it like an app.

## Preview other dates

Add `?date=YYYY-MM-DD` to the URL to pretend it is another day, for example
`?date=2026-12-15` for Day 3. You can also tap the app title 5 times quickly to
open a date picker. Preview mode keeps its own scratch progress, so it never
affects the real calendar.

| Preview date | What you see |
| --- | --- |
| `2026-12-01` | Countdown |
| `2026-12-13` | Day 1 |
| `2026-12-24` | Day 12 (finale) |
| `2026-12-26` | Event over |

## Notes

- Scratch progress is stored in each person's browser (`localStorage`). Clearing
  site data resets it, but past days always show in the history.
- Everyone sees the same day, based on their device's local date.
