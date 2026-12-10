# Impact Ladies playbook

An interactive team playbook for the Impact Ladies ultimate frisbee team: animated play boards, a "which play do we call?" guide, team info, a game day tracker and insights. It's one self-contained web page, published on GitHub Pages.

## Layout

```
docs/          The site: one self-contained page (index.html), no build step.
tools/         build_locked.py + login.html (the site build), team-sheet.gs (Google Sheet sync).
.github/       deploy-locked.yml publishes the site to Pages on every push to main.
DEVELOPMENT.md Notes for working on the page.
```

## Run it locally

```bash
python3 -m http.server 8000 --directory docs
# then open http://localhost:8000
```

## Tracker data

Logged points are saved on each device. Download a game as a CSV from the tracker, or send every point live to a shared Google Sheet:

1. In a Google Sheet, **Extensions → Apps Script**, paste in [`tools/team-sheet.gs`](tools/team-sheet.gs), then **Deploy → Web app** (Execute as: Me, access: Anyone).
2. Add the `/exec` link as a repository secret, `TEAM_SHEET_URL`, and re-run the deploy. Every phone then sends to the sheet by default.

Insights reads every phone's games back from the sheet, so everyone sees the whole team's numbers. To keep the Coach view to the coach, add a `COACH_PIN` repository secret and re-run the deploy; without it, the Coach view is open to everyone.

Keep the sheet link private: anyone with it can read and add points.
