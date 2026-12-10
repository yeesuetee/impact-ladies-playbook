# Impact Ladies 2027 playbook

An interactive playbook for the Impact Ladies (she.she) ultimate frisbee team, built from the 2027 playbook deck.

The app has five sections, Plays, Which call?, Team, Tracker and Insights, reached from the tabs in the top bar (a bottom tab bar on phones). Each section has its own link, such as `#tracker`. The **Display** button in the top bar lets each person pick who they are (to highlight their own jobs), switch to large text, and choose a System / Light / Dark theme. These are remembered on that device.

- **Play boards**: Default, Izzy, LX, Sarah and Wen Yan (offence), and Marina's Line and Amy (defence), with animated step-throughs and tap-to-highlight roles
- **Which play do we call?**: situation cards that open the matching play, with a record of how each call has gone in logged points
- **Team**: team rules, field calls, lines and a player lookup
- **Game day line tracker**: log who was on each point, O or D, the main call, the result, an optional note and (optionally) who scored, assisted and made the hockey assist, across every game in a tournament. Edit or delete any logged point afterwards. Download any game as a CSV, or send every point live to a shared Google Sheet
- **Insights**: hold and break rates, points played per player against the team average, longest back-to-back runs, call success rates, and a CSV export

## Layout

```
docs/          The site. One self-contained page, no build step.
  index.html
  .nojekyll
source/        The original PowerPoint deck the boards were drawn from.
tools/        extract_boards.py (player positions from the deck), team-sheet.gs (Google
              Sheet sync), build_locked.py + login.html (the PIN-locked build).
.github/      deploy-locked.yml publishes the PIN-locked site to Pages.
DEVELOPMENT.md Constraints, code map and checks for working on the page.
```

## Run it locally

Open `docs/index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000 --directory docs
# then open http://localhost:8000
```

## Publish with GitHub Pages, behind a team PIN

GitHub Pages only serves static files, so there is no server to check a PIN. Instead, the
**Deploy PIN-locked site** workflow reads the PIN from a GitHub Actions secret and encrypts
the page with it (PBKDF2 → AES-256-GCM). The published site is a PIN page holding only the
encrypted playbook; the browser decrypts it when the right PIN is typed. The PIN is never in
the published files. All of this works on GitHub's free plan.

1. Push this repo to GitHub.
2. **Settings → Secrets and variables → Actions → New repository secret**: name `PLAYBOOK_PIN`, value the team PIN.
3. **Settings → Pages → Build and deployment → Source: GitHub Actions**. Don't use "Deploy from a branch": that publishes `docs/` without the PIN.
4. Push to `main` (or **Actions → Deploy PIN-locked site → Run workflow**). The site appears at `https://<your-username>.github.io/<repo-name>/`.

Teammates enter the PIN once per device ("Keep me signed in" stores the derived key, never the PIN). **Display → Sign out on this device** asks for it again. To change the PIN, update the secret and re-run the workflow; everyone is then asked for the new one.

To try the locked build locally (needs `pip install cryptography`, and `localhost` or https, because browsers only allow the decryption there):

```bash
PLAYBOOK_PIN=246810 python3 tools/build_locked.py docs _site
python3 -m http.server 8001 --directory _site   # open http://localhost:8001
```

What the PIN does and doesn't protect:

- **The repo itself is still readable on a free plan.** Pages on the free plan needs a public repo, and `docs/index.html` in the repo is the unlocked playbook. The PIN keeps casual visitors to the site out; it doesn't hide the source from someone who finds the repo.
- **Use 6 or more digits, or a word passphrase.** The encrypted page can be downloaded and guessed at offline. 600,000 PBKDF2 rounds make each guess slow, but a 4-digit PIN only has 10,000 options.
- The tracker's saved games, the Display settings and the team sheet link are unaffected: same site, same device storage.

Things to know before you publish:

- **Private repos:** GitHub Pages from a private repository needs a paid plan (Pro, Team or Enterprise). On a free plan the repo has to be public.
- **The site is public without the PIN lock:** a Pages site can be opened by anyone with the link (only Enterprise Cloud can restrict Pages access). The page includes player names and line-ups, which is why the workflow above locks it.
- **The deck stays out of the site:** Pages only serves `docs/`, so `source/` (the PowerPoint) is not published.

## Where tracker data is saved

| Where the page runs | Where logged points are saved |
| --- | --- |
| claude.ai artifact | Shared database, live for everyone with access |
| GitHub Pages or a local file | The browser's local storage, on that device only |

Points logged in the claude.ai artifact are not carried over to the GitHub Pages copy, and vice versa. Use **Download this game (CSV)** in the tracker, or **Download CSV** in Insights, to keep a copy.

### Team sheet: one record, whoever is tracking

To collect every point in one place as it's logged, from any teammate's phone:

1. Create a Google Sheet, then **Extensions → Apps Script**. Paste in [`tools/team-sheet.gs`](tools/team-sheet.gs) and save.
2. **Deploy → New deployment → Web app**, with *Execute as: Me* and *Who has access: Anyone*. Copy the web app link (it ends in `/exec`).
3. In the playbook, open **Tracker → Team sheet**, paste the link and tap **Connect**.
4. Tap **Copy setup link for teammates** and send it to whoever tracks next. Opening it connects their phone.

**Or build the link in, so every phone uses the sheet by default:** add the `/exec` link as a second repository secret, `TEAM_SHEET_URL`, and re-run the deploy. It is added to the playbook before encryption, so only people with the PIN can see it, and it never appears in the repo. Anyone can still tap **Disconnect** to stop sending from their phone.

Each logged point, note, undo or deleted game updates that game's rows on the sheet's **Points** tab, with these columns: game, date, opponent, point number, O/D, call, result, running score, players, note, time, who logged it, and the goal, assist and hockey assist. If a phone has no signal, its points wait and send when it's back online. **File → Download → CSV** in Google Sheets gives you the CSV.

Anyone with the link can add rows, so keep it within the team, and don't commit it to this repo. Use one tracker per game: if two phones log the same game, the last one to send replaces the other's rows.

## Regenerating board positions

```bash
pip install python-pptx
python tools/extract_boards.py source/Playbook_Impact_Ladies_2027.pptx > boards.json
```

The output is normalised 0–1 coordinates per slide, which map onto the `PLAYS` array in `docs/index.html`.
