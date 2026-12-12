# Development notes

Context for continuing work on this repo: constraints, a code map, assumptions and how to check changes.

## What this is

A single-page interactive playbook for the Impact Ladies ultimate frisbee team, drawn from the team's playbook deck. The deck (`source/`) and `tools/extract_boards.py`, which read player positions from it, are kept locally only and are git-ignored: the site doesn't need them. It started as a claude.ai artifact and was moved here so it can be hosted on GitHub Pages.

## Constraints

- **One file, no build step.** Everything (HTML, CSS, JS) lives in `docs/index.html`. Keep it that way unless asked otherwise.
- **Vanilla JS (ES5 style), no framework, no dependencies.** The only external request is Google Fonts (Bricolage Grotesque, Atkinson Hyperlegible).
- **GitHub Pages is deployed by `.github/workflows/deploy-locked.yml`, not from the `docs/` branch folder.** `tools/build_locked.py` encrypts `docs/index.html` with the `PLAYBOOK_PIN` secret (PBKDF2-SHA256 600k with a fixed salt, so "keep me signed in" survives redeploys; AES-256-GCM with a random IV) into `tools/login.html`, written to `_site/`. The login page stores the derived key in `impact-ladies-key`, then `document.write`s the playbook and sets `window.__PIN_LOCKED`, which shows **Sign out on this device** in the Display panel. `docs/index.html` itself stays unencrypted and must keep working on its own (claude.ai artifact, local preview). The repo is public on the free plan, so `docs/` is still readable on GitHub: don't put anything private there.
- **Must keep working in both environments:**
  - Inside a claude.ai artifact, `window.claude.use("db" | "downloads" | "user")` is available and the tracker uses the shared `db`.
  - Everywhere else, `window.claude` is undefined, so the tracker falls back to `localStorage` (key `impact-ladies-tracker-v1`) and CSV export falls back to a Blob download (`FALLBACK_DL`).
- Light and dark themes are driven by CSS variables on `:root` (design tokens for spacing, type, radii and elevation live there too). The app bar has a **Display** button (`#dispBtn`) that opens a panel with three per-device settings, all applied by a small inline script in `<head>` before first paint where needed; storage errors are ignored:
  - **Who are you?** (`impact-ladies-me`, global `ME`; the list has a Coach group from `COACHES`, then the players; coaches aren't in the tracker roster, get "Coach" as their job and no "Your game" card): highlights that player's jobs: a "Your jobs" card at the top of Team, `<mark>` in the line tables, the lookup preselected, a "You" tag on matching Marina's Line roles, an outline on her tracker chip, and an underline in Insights bars.
  - **Text size** (`impact-ladies-text`): "lg" sets `data-text="lg"` on `<html>`, which overrides the type tokens and `--tap`.
  - **Colour theme** (`impact-ladies-theme`): System / Light / Dark, applied as `data-theme`. "System" removes the key.
- Respect `prefers-reduced-motion`. Don't carry meaning by colour alone (Insights flags use ▲/▼ as well as red/blue; tracker chips say "Last point" / "N in a row").

## Code map (all in `docs/index.html`)

- **Sections (views):** the page is split into five views, one visible at a time: `plays`, `calls` (Which play do we call?), `team` (rules, field calls, lines and player lookup), `tracker` and `insights`. Each is a `section.view[data-view]`. `showView(name)` switches them, updates `aria-current` on the `.tab` buttons and the URL hash (`#tracker` etc. deep-links). The tabs sit in the sticky app bar on desktop and become a fixed bottom tab bar at 900px and below.
- **Play picker:** `renderNav()` builds the Offence and Defence groups: a left rail on wide screens, wrapping chips under 1180px.

- `PLAYS`: every play and its boards. Each board has `t` (title), `S` (smiley position), `o` (our numbered players), `d` (defender bars: `[colour, x, y, length, rotation]`), plus optional `tris`, `paths`, `zones`, `box`, `notes`, `roles`, `aim`, `vs`.
  - Coordinates are 0–1 over the field. `zoom: true` boards use the endzone close-up.
  - `paths` with `derived: 1` are drawn from the written notes, not the slides (shown in yellow and labelled on the page). `derivedNote` can be `true` (the standard label) or a string for a custom label, e.g. LX's clearing steps, which were added after the deck.
- A play can have `variants: [{k, label, boards}]` instead of `boards` (LX: Middle / Sideline). Tabs appear above the field (`renderVariants`), and `p.boards` is pointed at the active variant (`p.vi`), so the board renderer, dots and Play through work unchanged.
- `SITUATIONS`: the "Which play do we call?" cards. Tapping one calls `showView("plays")` then `go()`.
- `LINES`, `MARINA`, `UP`, `WENYAN`: roster data from the last slides.
- `drawField`, `renderOverlays`, `renderTokens`, `go(playIndex, boardIndex)`: the board renderer. Tokens are keyed and animated with CSS transforms between boards.
- Full-field boards show a striped "Direction of attack" arrow (`#dir`) above the field, pointing right as on the slides; endzone close-ups (`zoom`) show it pointing up beside the field instead (`#dirUp`).
- `drawZones(z, hh)` draws zones 1–3 on every board: faint dashed lines and small labels. Facing the direction of attack, zone 1 is on the left and zone 3 on the right, so on full-field boards they run top to bottom (labels in the right endzone), and on endzone close-ups left to right (labels along the top edge).
- `lxClear(c)` builds the four LX clearing-rotation boards; the Middle and Sideline variants call it with `LX_MID` / `LX_SIDE` (disc, handler-side players, attacking point and defenders that differ).
- **Tracker state `T`:** `games: [{id, opp, createdAt, points: [{side, line[], call, calls?, result, t, note?, by?, goal?, assist?, hockey?, to?}]}]`, plus `roster`. Builder state: `side`, `sel`, `calls[]`, `note`, `goal: {s, a, h}`, `to`; `renaming` is true while the opponent name is being edited; `editing` is the index of the point open in the log editor (-1 when none).
  - In claude.ai, each game is one doc in the `games` collection, and the roster is in `meta/roster`.
  - **Several calls per point:** the builder and the log editor use tap-to-select call chips (`callChips`), kept in tap order. `call` is always the first call, so older points and older copies of the app still read; `calls` holds them all when there are 2+. Always read calls through `pcalls(p)`, and write with `setCalls(p, list)`. The CSV/sheet "Call" column joins them with " + " (`callsName`). In every call stat a point counts once for each of its calls, so call totals can add up to more than the points.
- `PEOPLE` (every job per name) and `renderRoster()`: the Team tables, player lookup and "Your jobs" card.
- **Only the coach and Suet manage games:** starting a game (`#newGame`, `#addGame`), Rename and Delete this game show only when the Display name is a coach (`COACHES`) or in `GAME_ADMINS` (`canManage()`); everyone else sees `#newGameHint` and picks an existing game. Not a lock: anyone can choose those names. Logging and editing points stay open to everyone.
- **Rename the opponent:** the Rename link under the score opens `oppEditor(g)`; saving sets `g.opp` and goes through `persistGame`, so the team sheet rewrites that game's rows with the new name. Other phones that already copied the game keep their own copy's name.
- **Turnovers per point:** `to` (a whole number, stored only when above 0) is counted with the − / + `stepper()` under Next point (`#toStep`, state `T.to`, reset after each point, put back by Undo) and in the log editor. It is the last CSV/sheet column ("Turnovers"). It isn't tied to a player.
- **A point needs exactly 7 on the line:** We scored / They scored (and Save in the log editor) stay disabled until 7 players are picked; `lineCount()` says how many more to pick or take off.
- Each point can carry a `note` (typed in the builder before logging, or added/edited later from the log or the "Add a note" button in `#trkStatus`) and `by` (the Display panel name of whoever logged it).
- **Edit point** on any logged point opens `pointEditor(g, i)`: side, result, line, call, scorers and note, or delete that point. Saving goes through `persistGame`, so the team sheet is rewritten for that game.
- On points we score, optional `goal`, `assist` and `hockey` (player names from that point's line) are picked in `#scorers` (state `T.goal`) or later in the log editor. They feed the CSV/sheet columns and the Scoring table in Insights (`stats().P[n].g/a/hk`). None are required. **Rule:** scorers only exist on points we scored. The builder, the editor and every stat already enforce it, and `cleanGames()` strips them from "They scored" points whenever games load (local storage, the claude.ai db, the team sheet and its cache).
- `gameRows(g)` / `ROW_HEAD` build one row per point; the same columns go to the CSV downloads (`#trkCsv` for the current game, `#exportCsv` in Insights) and to the team sheet.
- **Team sheet (optional):** `sheetSend(g)` is called from `persistGame`/`persistDelete` and POSTs the whole game (`{gameId, rows}`, text/plain, `no-cors`) to a Google Apps Script web app, which replaces that game's rows. A game with no points sends one "Game started" row (`startRow`) so it shows up straight away. The script is `tools/team-sheet.gs` (outside `docs/`). The link is per device (`impact-ladies-sheet`); unsent games queue in `impact-ladies-sheet-pending` and retry on the next change, on `online`, every 30 seconds while a send has failed, and when the page comes back into view (`visibilitychange`, `pageshow`). Logging works with no connection; points reach the sheet once it's back. A `?sheet=<link>` URL connects a device, then is stripped from the address bar. Never commit a real web app link. On the PIN-locked build, `build_locked.py` fills `var SHEET_DEFAULT=""` from the `TEAM_SHEET_URL` secret before encrypting, so every device is connected by default; `impact-ladies-sheet` then holds a hand-entered link, `"default"` or `"off"` (Disconnect).
- After logging a point we scored, `pointMoment(g)` adds one team-level shout-out above the confirmation (25th/50th goal, comeback, N in a row, a break). It never names a player.
- Tracker chips show how many points in a row each player has just played. Logging a point shows a confirmation in `#trkStatus` (a live region) with an Undo; `undoPoint()` puts that point's line, side and call back in the builder.
- **Pinned diagram on phones** (≤900px wide and ≥560px tall): `#fieldBlock` (direction arrow + field) is `position: sticky` under the app bar so the notes scroll beneath it. `.stage` is `display: contents` there so the sticky block spans the notes too. An IntersectionObserver on `#pinSentinel` adds `.pinned`, which shows a compact step bar (`#pinPrev`, `#pinTitle`, `#pinNext`). The field is capped at 42vh.
- The field supports swipe left/right on touch to change step; step dots mark done steps and use `aria-current="step"`.
- A print stylesheet hides the app chrome so a play, the lines or Insights can be printed.
- **Insights** has two views (`T.insView`, stored in `impact-ladies-insview`), a scope (One game with a game picker `#insGameSel`, or Whole tournament) and sortable tables (`makeSortable` runs on every `#insBody table`; `sortKey` reads "3 of 5", "2/5", "61% / 38%", "+4"):
  - **Team** (`renderTeamInsights`), for everyone: headline numbers, Good moments (positives only), "Your game" for the Display name, score flow or games table, calls with a plain-words label, Scoring (`scoringTable`, with a Total column) and Connections. No rankings or comparisons between players.
  - **Coach** (`renderCoachInsights` + `renderCoachMore`), behind the coach PIN: KPIs, takeaways, points-played bars with ▲/▼ flags (±25% of the team average), player detail (+/−, scored with her on / off, longest run), Scoring, calls split by O/D, score flow per game, opponents, momentum, early vs late, by day, playing time by game, Turnovers (`turnoverCard`: totals, scoring rate on points with 0 / 1 / 2+ turnovers, O vs D, by game and by call), preset lines (6 of 7 players from a `PRESETS` line), calls by opponent / by player, connections, pairs (4+ points together) and filterable point notes. The CSV download is coach-only.
  - **Coach PIN:** `build_locked.py` fills `var COACH_HASH=""` with the SHA-256 of the `COACH_PIN` secret, inside the encrypted page; `coachCheck` hashes what's typed and compares. Unlocked per browser tab (`sessionStorage`). No secret (and locally) means the coach view is open. Deliberately light: it keeps the view tidy, not the data secret (everyone can see the whole team's games).
  - **Fun facts (Coach view, top of `renderCoachMore`):** a game recap or "Tournament so far" line with "Copy for the team chat" (`recapCard`); Team challenges with progress bars (`challengeCard`): Spread the love (different players with a goal, assist or hockey assist: 6 per game, or the whole roster across the tournament), Break target (3 per game) and Hold on O (70%), all fixed in `GOALS`; Call bingo for the selected game or the whole tournament (`bingoCard`); and every player's Milestones (`milestones()`, `BADGES`, `milestoneCard`), with "new" for ones unlocked in the selected game.
  - **Good moments** (Team view) also lists comebacks (down 2+ then level or ahead, `comeback`), every O point held, a 25th/50th… goal of the tournament (`goalMilestone`), new thrower → catcher connections (`newConnections`) and how many players got on the scoresheet.
  - **Whole team's games:** `sheetLoad` fetches `?action=games` from the team sheet (on load and when Insights opens, at most once a minute, plus a Refresh link) and `rowsToGames` turns the rows back into games, cached in `impact-ladies-sheet-cache`. `insGames()` merges them with this phone's games (local copies win; games waiting to be deleted are dropped). In claude.ai the shared `db` already has everyone's games. `#insData` says where the numbers come from. `window.__SHEET_MOCK` is a test hook for previews without a real sheet.
  - `stats()` is shared by both views.
- **Tracker game list from every phone:** `trkGames()` lists this phone's games plus team sheet games from other phones (`T.sheetGames`). Picking one calls `adoptGame()`, which copies it into `T.games` so points can be logged to it. After each sheet load, `refreshFromSheet()` replaces a local game with the sheet copy when the sheet has the same points plus more (another phone carried on) and this phone has nothing waiting to send for it. `sheetLoad` also runs when the Tracker tab opens. Deleting a game drops it from the sheet cache too.

## Assumptions from the original deck

These are not stated outright in the slides and may need confirming with the coach:

- **Wen Yan layers:** players 3, 4 and 5 are the "Wen" (1st) layer; 6 and 7 are "Yan" (2nd).
- **"UP" sheet:** read as the D-line roster.
- **Coach's take boxes:** suggestions added during the build, not from the deck.
- **Amy calls:** Amy vs vert and Amy vs ho are logged as one call ("amy") in the tracker.
- **LX clearing rotation** (from the team's newer slides, `source/For Suet.pptx`, not in the original deck; the slides show Middle, and the Sideline tab uses the same rotation and spots at the user's request): if 4 isn't open in the attacking point, the back line rotates through the centre. 6 cuts in, 5 slides to the back middle, 4 clears to the back right; then 5 cuts in, 6 clears back left, 7 slides to the middle; then 7 cuts in, 5 clears back right, 4 slides to the middle. The positions are from the slides; the yellow arrows are drawn between them.

## Ideas not built yet

- **Shared tracker on GitHub Pages:** two phones logging the same game at the same time overwrite each other on the sheet (the last sender wins).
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
- Logging a few points (with a note) updates the score, the log, the CSV, the badges on names, Insights, and the "Which play do we call?" records.
- Phone width (390px) has no horizontal scroll, on every tab.
- Both themes (System, Light and Dark in the Display panel) and Large text look right, including the field board and Insights bars.
- Insights: Team and Coach views, One game (with the game picker) and Whole tournament, tapping table headers to sort, and a point with several calls counting for each call.
- To preview Insights with data, serve a copy of the page with a small script injected at the top of `<head>` that seeds `impact-ladies-tracker-v1` with made-up games and sets `window.__SHEET_MOCK = function(params){ return Promise.resolve({ok:true, rows:[...]}) }` to stand in for the team sheet. Use a different port so the real local data isn't touched. Never commit the seed.
