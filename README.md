# pages.tripleboost.net

Free hosting for TripleBoost client pages (strategies, landings, briefs), served by GitHub Pages from `docs/`.

- Catalog of every page: https://pages.tripleboost.net/all/
- Each page: `docs/<slug>/` → https://pages.tripleboost.net/<slug>/
- `docs/pages.json` lists every page (title, client, type, dates, old Netlify URL).
- Publish / import / remove: `python3 scripts/pages.py --help`.

Every HTML page gets `noindex` so client pages never show up in Google under tripleboost.net.
