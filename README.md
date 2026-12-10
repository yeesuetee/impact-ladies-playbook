# Impact Ladies 2027 playbook

An interactive playbook for the Impact Ladies (she.she) ultimate frisbee team, built from the 2027 playbook deck.

The app has five sections, Plays, Which call?, Team, Tracker and Insights, reached from the tabs in the top bar (a bottom tab bar on phones). Each section has its own link, such as `#tracker`. The **Display** button in the top bar lets each person pick who they are (to highlight their own jobs), switch to large text, and choose a System / Light / Dark theme. These are remembered on that device.

- **Play boards**: Default, Izzy, LX, Sarah and Wen Yan (offence), and Marina's Line and Amy (defence), with animated step-throughs and tap-to-highlight roles
- **Which play do we call?**: situation cards that open the matching play, with a record of how each call has gone in logged points
- **Team**: team rules, field calls, lines and a player lookup
- **Game day line tracker**: log who was on each point, O or D, the main call, the result and an optional note, across every game in a tournament. Download any game as a CSV, or send every point live to a shared Google Sheet
- **Insights**: hold and break rates, points played per player against the team average, longest back-to-back runs, call success rates, and a CSV export

## Layout

```
docs/          The site. One self-contained page, no build step.
  index.html
  .nojekyll
source/        The original PowerPoint deck the boards were drawn from.
tools/        Script that pulls player positions out of the deck.
CLAUDE.md      Context for picking this up again with Claude.
```

## Run it locally

Open `docs/index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000 --directory docs
# then open http://localhost:8000
```

## Publish with GitHub Pages

1. Push this repo to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/docs`.
4. The site appears at `https://<your-username>.github.io/<repo-name>/`.

Things to know before you publish:

- **Private repos:** GitHub Pages from a private repository needs a paid plan (Pro, Team or Enterprise). On a free plan the repo has to be public.
- **The site is public:** a Pages site can be opened by anyone with the link, even when the repo is private (only Enterprise Cloud can restrict Pages access). The page includes player names and line-ups.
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

Each logged point, note, undo or deleted game updates that game's rows on the sheet's **Points** tab, with these columns: game, date, opponent, point number, O/D, call, result, running score, players, note, time and who logged it. If a phone has no signal, its points wait and send when it's back online. **File → Download → CSV** in Google Sheets gives you the CSV.

Anyone with the link can add rows, so keep it within the team, and don't commit it to this repo. Use one tracker per game: if two phones log the same game, the last one to send replaces the other's rows.

## Regenerating board positions

```bash
pip install python-pptx
python tools/extract_boards.py source/Playbook_Impact_Ladies_2027.pptx > boards.json
```

The output is normalised 0–1 coordinates per slide, which map onto the `PLAYS` array in `docs/index.html`.
