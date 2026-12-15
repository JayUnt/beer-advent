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

These come from the Google Sheet (see below), so updating the sheet updates the
site. No redeploy needed. The site re-reads the sheet every 2 minutes.

## Connect the Google Sheet

The site reads names, numbers, drop-off and pick-up status, beers, and dates from
your sheet through a small Apps Script. Phone numbers and notes in the sheet are
never sent to the site.

1. Open the sheet and go to **Extensions → Apps Script**.
2. Delete the placeholder code and paste in the contents of `apps-script/Code.gs`.
3. Click **Deploy → New deployment**, choose **Web app**, set **Execute as: Me**
   and **Who has access: Anyone**, then click **Deploy** and authorize it.
4. Copy the web app URL into `SHEET_URL` in `src/config.ts`, commit, and push.
5. Check it: open the URL in a browser. You should see JSON with your participants
   and dates.

If you change `Code.gs` later, go to **Deploy → Manage deployments**, edit, and
choose **New version**. The URL stays the same.

The script expects this layout:

- **Row 1 headers:** `Person`, `Participating`, `Number`, `Dropped Off`,
  `Picked Up`, and optionally `Brewery` and `Beer` (shown together as
  "Brewery · Beer"). Use `Y` to mark a yes. Any participant
  with `N` in `Participating` is left out.
- **Dates:** the script reads these four labels anywhere on the sheet, and each
  date comes from the Reality column (two columns to the right of the label):
  `Drop Off By`, `Ready To Pick Up`, `First Beer`, and `Last Beer`. Dates look
  like `12/7`. Day 1 is First Beer, and the event runs through Last Beer.
- **Pick-up date:** `Ready To Pick Up` switches the screen to "Ready to pick up"
  on that day. Leave its Reality cell blank until you know it.
- **Tab:** the script reads the tab named after the year, such as `2026`. For
  next season, set `YEAR` to `2027` at the top of `Code.gs`, add a tab named
  `2027`, and deploy a new version.

If the sheet can't be read, the site shows the last copy it saved. If it has
never been read, it uses the fallback data in `src/config.ts` and
`src/data/participants.ts`.

## Ratings and comments

After a beer is revealed, anyone can rate it (¼ to 5 stars) and leave a comment.
Each person's name is free text and is remembered on their phone. Submitting
again with the same name and day replaces the earlier rating.

- Ratings are saved to a tab named `Ratings <year>` (for example `Ratings 2026`).
  The script creates it the first time someone rates. Columns: `Timestamp`,
  `Day`, `Name`, `Rating`, `Comment`. You can edit or delete rows there directly.
- The script must be deployed as a new version (see **Connect the Google Sheet**)
  for ratings to work. Until then, the site shows the sheet's existing data and
  the rate button reports that the rating couldn't be saved.
- Limits: name 30 characters, comment 500. These are enforced in the script too.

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
