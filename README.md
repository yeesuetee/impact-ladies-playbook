# Impact Ladies playbook

An interactive team playbook for the Impact Ladies ultimate frisbee team: animated play boards, a "which play do we call?" guide, team info, a game day tracker and insights. It's one self-contained web page, published on GitHub Pages behind a team PIN.

## Layout

```
docs/          The site: one self-contained page (index.html), no build step.
tools/         build_locked.py + login.html (the PIN-locked build), team-sheet.gs (Google Sheet sync).
.github/       deploy-locked.yml publishes the PIN-locked site to Pages.
DEVELOPMENT.md Notes for working on the page.
```

## Run it locally

```bash
python3 -m http.server 8000 --directory docs
# then open http://localhost:8000
```

## Publish behind a team PIN

The **Deploy PIN-locked site** workflow encrypts the page with a PIN stored as a GitHub secret. The published site asks for the PIN and decrypts the playbook in the browser; the PIN is never in the published files.

1. **Settings → Secrets and variables → Actions → New repository secret**: `PLAYBOOK_PIN`.
2. **Settings → Pages → Source: GitHub Actions**.
3. Push to `main`, or run the workflow from the Actions tab.

To change the PIN, update the secret and re-run the workflow. On the free plan the repo is public, so the PIN protects the website, not the code in this repo.

## Tracker data

Logged points are saved on each device. Download a game as a CSV from the tracker, or send every point live to a shared Google Sheet:

1. In a Google Sheet, **Extensions → Apps Script**, paste in [`tools/team-sheet.gs`](tools/team-sheet.gs), then **Deploy → Web app** (Execute as: Me, access: Anyone).
2. Add the `/exec` link as a second repository secret, `TEAM_SHEET_URL`, and re-run the deploy. Every phone then sends to the sheet by default.

Keep the sheet link private: anyone with it can add rows.
