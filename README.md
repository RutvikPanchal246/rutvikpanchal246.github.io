# BigBug Games

Static GitHub Pages website. Python 3.9+ and curl are enough to rebuild it.

## Publish

In Settings → Pages → Build and deployment, select GitHub Actions. Enable Actions and push the files to main. The “Sync Google Play and publish” workflow runs on push, manually from Actions and every Monday at 02:23 UTC. Check the first run in Actions. No API keys are needed.

The workflow reads the public English Google Play developer page, fetches listing metadata and icons, and publishes the rendered site as a Pages artifact. Scheduled runs do not commit changes to this repository. Listings must appear on the public developer page. Regional differences, delayed indexing, rate limits, changes to Play markup or a paginated catalog can affect discovery. A failed build leaves the prior deployment in place. A title missing from the checked-in catalog's expected set stops publication. For a deliberate removal, remove its catalog entry and generated detail page before rebuilding.

## Edit and preview

- Set official HTTPS profile URLs in socials.json. Blank entries are hidden. The footer links directly to these profiles.
- Edit the page templates and official policy URLs in scripts/build.py, styles in assets/style.css, and legacy URL mappings in scripts/sync.py. Generated HTML is overwritten on build.
- The footer and local legal redirects point to Google Sites. App-specific Play policies take precedence on detail pages.
- New releases use the package ID for their URL. GAME_ categories go into Games. Other categories go into Apps.

Run from the repository root. Skip the first command for offline work with the checked-in catalog.

```sh
python3 scripts/sync.py
python3 -B scripts/build.py
python3 scripts/check.py
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ for the local preview.
