# Healing Drops

Static site for Dr Sheetal Jain (drsheetaljain.com). Pages: Home, Treatments, News, Research.

News and Research are filled from `data/news.json` and `data/research.json`.
`scripts/build_feed.py` (stdlib only) builds them from Google News RSS, Hpathy RSS, PubMed and Europe PMC.
`.github/workflows/daily-feed.yml` runs it daily at 06:00 IST and commits only `data/` to the default branch.
Links, headlines, dates and abstract excerpts only. Run locally: `python3 scripts/build_feed.py && python3 -m http.server`.

## Newsletter
HomeoHeals signup box on News and Research uses Buttondown's embed form. Set `window.HD_NEWSLETTER` in `assets/config.js` to the Buttondown username to enable it (empty means "coming soon").
`data/digest.md` is rebuilt daily with the items first seen in the last 24 hours, for pasting into a Buttondown issue.
