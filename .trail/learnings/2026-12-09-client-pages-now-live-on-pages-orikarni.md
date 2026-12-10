---
title: "Client pages now live on pages.tripleboost.net (GitHub Pages), not Netlify; pagesAdmin edits that repo"
author: Orikarni
date: 2026-12-09
branch: main
cost: { minutes: 30, tokens: 200430 }
id: l-545b39af
scope: repo
status: active
src: agent
touches:
  - scripts/pages.py
  - docs/all/index.html
  - docs/pages.json
---

## Decided
- 2026-12-09 Yair dropped Netlify (paid $34, ~86% of credits were deploys). All 104 pages from the 4 Netlify accounts were copied to the public repo yairkarni9-triple/tripleboost-pages (GitHub Pages from /docs, CNAME pages.tripleboost.net in the Wix DNS zone). Netlify itself was left untouched on purpose.
- Local tool: ~/Desktop/tripleboost-website/pages-site/scripts/pages.py (publish / import <netlify-name> / remove). Every page gets noindex; docs/pages.json feeds the catalog /all/.
- supabase/functions/pagesAdmin edits/deletes pages by committing to that repo through the Git Data API (delete = a full tree without docs/<slug>/, since base_tree cannot remove a folder). Auth: x-pages-key, sha256 in private_secret 'pages_admin_key_hash'; GitHub fine-grained token in private_secret 'github_pages_token'.

## Tried and ruled out
- Netlify API raw file download (Accept: application/vnd.bitballoon.v1.raw on /sites/<id>/files/<path>) returns JSON metadata, not the file. Download from the live netlify.app URL instead; skip netlify.toml/_redirects (404).
- Netlify invoices are not in the public API (accounts/<id>/invoices, billing/*, receipts all 404). Only the dashboard billing page shows them.

## Watch out
- The catalog commits to main from the server. pages.py runs pull --rebase before push. Never force-push that repo, or catalog edits and deletes are lost.
- Pages using Netlify Forms (barpinto-tattoo, the form part of yuli-lev-webinar) or Netlify Functions (tripleboost-plans, motomea-live) don't fully work on GitHub Pages.
- Resetting the Pages custom domain makes GitHub commit Delete/Create CNAME. Pull before pushing.
- crm-migration/.env SUPABASE_ACCESS_TOKEN has expired. Deploy functions with the Supabase MCP.
