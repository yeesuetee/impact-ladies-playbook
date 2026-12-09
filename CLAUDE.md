# CLAUDE.md

Context for continuing work on this repo with Claude.

## What this is

A single-page interactive playbook for the Impact Ladies ultimate frisbee team, built from `source/Playbook_Impact_Ladies_2027.pptx`. It started as a claude.ai artifact and was moved here so it can be hosted on GitHub Pages.

## Constraints

- **One file, no build step.** Everything (HTML, CSS, JS) lives in `docs/index.html`. Keep it that way unless asked otherwise.
- **Vanilla JS (ES5 style), no framework, no dependencies.** The only external request is Google Fonts (Bricolage Grotesque, Atkinson Hyperlegible).
- **GitHub Pages serves `docs/`.** Don't put anything private in that folder.
- **Must keep working in both environments:**
  - Inside a claude.ai artifact, `window.claude.use("db" | "downloads" | "user")` is available and the tracker uses the shared `db`.
  - Everywhere else, `window.claude` is undefined, so the tracker falls back to `localStorage` (key `impact-ladies-tracker-v1`) and CSV export falls back to a Blob download (`FALLBACK_DL`).
- Light and dark themes are driven by CSS variables on `:root`. Respect `prefers-reduced-motion`.

## Code map (all in `docs/index.html`)

- `PLAYS`: every play and its boards. Each board has `t` (title), `S` (smiley position), `o` (our numbered players), `d` (defender bars: `[colour, x, y, length, rotation]`), plus optional `tris`, `paths`, `zones`, `box`, `notes`, `roles`, `aim`, `vs`.
  - Coordinates are 0–1 over the field. `zoom: true` boards use the endzone close-up.
  - `paths` with `derived: 1` are drawn from the written notes, not the slides (shown in yellow and labelled on the page).
- `SITUATIONS`: the "Which play do we call?" cards.
- `LINES`, `MARINA`, `UP`, `WENYAN`: roster data from the last slides.
- `drawField`, `renderOverlays`, `renderTokens`, `go(playIndex, boardIndex)`: the board renderer. Tokens are keyed and animated with CSS transforms between boards.
- **Tracker state `T`:** `games: [{id, opp, createdAt, points: [{side, line[], call, result, t}]}]`, plus `roster`.
  - In claude.ai, each game is one doc in the `games` collection, and the roster is in `meta/roster`.
- `stats()` and `renderInsights()`: all insight maths. The "over/under-played" flag threshold is ±25% of the team average.

## Assumptions from the original deck

These are not stated outright in the slides and may need confirming with the coach:

- **Wen Yan layers:** players 3, 4 and 5 are the "Wen" (1st) layer; 6 and 7 are "Yan" (2nd).
- **"UP" sheet:** read as the D-line roster.
- **Coach's take boxes:** suggestions added during the build, not from the deck.
- **Amy calls:** Amy vs vert and Amy vs ho are logged as one call ("amy") in the tracker.

## Ideas not built yet

- **Shared tracker on GitHub Pages:** data is per-device there. Options: Supabase, Firebase, or a small serverless endpoint. This needs a decision on who can write.
- **Izzy (zone O) extras:**
  - Tap-to-swing passing with the zone shifting.
  - Shaded pockets.
  - A crash-cut animation step.
  - Handler options overlay.
  - A zone-type toggle.
- **Split the Amy call** into vs vert and vs ho in the tracker.
- **Import a CSV** back into the tracker.

## Checking changes

Serve `docs/` locally (`python3 -m http.server 8000 --directory docs`) and check:

- Every play and every step renders, including the LX and Sarah endzone boards.
- Logging a few points updates the score, the badges on names, Insights, and the "Which play do we call?" records.
- Phone width (390px) has no horizontal scroll.
