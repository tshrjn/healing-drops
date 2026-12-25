# HomeoXiv: result

Pull request: https://github.com/tshrjn/healing-drops/pull/19 (not merged)
Preview: https://homeoxiv-git-claude-adoring-ptolemy-yi27rp-ironlabs-ai.vercel.app

The site is built and runs on the full catalogue: 1,507 real papers from 1980 to 2026, of which 1,400 are about homeopathy and 107 only mention it. They come from 1,099 institutions and 4,292 authors. 1,071 have an AI summary written from the abstract. The 174 written from full papers are hidden: 40 of them were read against the papers, and 13 had something important wrong. A second AI model now checks every new summary, and those will come back once they have passed.

## Done

- Feed with New, Trending, Most starred, Most cited and Following. Filters for study type, year, institution, outcome, open access and topic. Papers that only mention homeopathy are left out of New and Most cited unless included with a filter
- Paper page with the AI summary beside the abstract, study facts with the main result first, limits, citations and related papers
- PDF reader where the licence allows it, with the summary beside it and marks where readers commented
- Search over papers, people, institutions and topics, with suggestions while typing. Pages for each author, institution and topic, and lists of all people and institutions
- Accounts by email, stars, follows, threaded comments on a chosen passage, drafts that survive sign-in, notifications, reports, daily limits and moderation
- Names that could pass for the doctor, the site or its staff are refused, and only accounts named in the settings carry a staff label
- Dark mode, phone layout, keyboard shortcuts, share images, sitemap
- `ingest` and `summarize` scripts that build the catalogue ahead of time, so no page view calls a model

[FEATURES.md](FEATURES.md) has every feature with its status.

## Checked

| What | How |
|---|---|
| Rules, catalogue, community, sign-in | 334 tests, with a real Postgres and a local Better Auth server standing in for Neon Auth |
| Sign-up, code, reset, star, comment, reply, report, hide, delete my data | 39 steps driven through Chromium against that stand-in, plus 34 for private highlights and notes, 11 for drafts and PDF marks, 27 for names, the phone header, the section bar and the citation sheet, and 10 for PDF pages that fail |
| Accessibility | Automated WCAG A and AA rules on 18 pages, in light and dark, wide and phone: no reports |
| Real pages | 287 pages of the full catalogue opened in Chromium, with and without the database: no page errors. This includes all 113 papers with more than 10 authors |
| Figures | All 81 that pass the rules were looked at. They are charts, diagrams and flow charts. The rules drop 48 of the 115 shown before, among them photographs of patients, a portrait and a map by someone else |
| Conflict statements | 215 of 682 changed when ethics, consent and key messages were taken out. A search of the result found none left |
| Speed | The home page went from 10 database queries to 1 on a repeat view, and a load clears the copy within half a minute. On a slowed line, the first PDF page of the largest file tried went from 7.4 to 2.8 seconds, and others take about 2 |
| Loading the catalogue | From a database 200 ms away, a load takes 10 seconds when 236 institutions have moved and 6 when little has changed. The version before took minutes, one round trip for each page that moved. A reader who stars a changing paper meanwhile waited 2.2 seconds at most, and before for the whole load. Both versions leave the same data in every table |
| Attack paths | Null bytes in addresses gave a server error on seven pages and now give “not found”. The content policy is on, and all 287 pages above run under it |
| Long discussions | 2,000 replies in one chain load in under a second. Before, 900 crashed the browser tab |
| Study types | The title of every paper labelled as a trial was read, and its text checked for plant and animal subjects. All 164 are studies in people. Retraction notices, plant and animal experiments no longer count as trials |
| Institutions | All 1,286 names were read. Spellings, translations and old names of one place now share a page, which leaves 1,099. Bodies that only sound alike stay apart |
| Authors | 113 names had more than one page, 259 pages in all. The papers behind them were compared by hand. 72 people were joined, each with a written reason, and 34 names keep two pages because nothing shows that they are one person |
| Old addresses | In a test load, 236 old institution addresses, the addresses of joined authors and one duplicate paper led to the new page. Stars, comments and follows move with them |
| Papers that leave | A paper that leaves the list is hidden everywhere and comes back with its stars and comments. A load that would hide many papers stops |
| Database down | Every kind of page answers with a server error, so search engines do not index the message |
| Same name, one journal | Two papers in one journal by the same name are joined only when they name no institution and no other author. That rule now joins 29 papers of 10 people, all read by hand, where it joined 55 before, some of them wrongly |
| Layout | 4 cards at 1440x900 with the last one touching the edge, a full card on the first phone screen, no sideways scroll at 320px. On 60 papers on a phone, the summary starts about 475px from the top at the median, where the reviewer measured 690 on one |
| No settings | A clean clone builds and runs read-only |

## Not checked yet

- Real Neon Auth: account deletion since the fix. Sign-up, sign-in, sign-out and password reset worked
- The result label on real data. No summary in the catalogue has been checked yet. The checker itself caught 12 of the 13 summaries known to be seriously wrong
- Links to retraction notices, which need the next `ingest`. The code is tested with invented records only
- Questions about a paper against the live model
- Google sign-in, which is switched off

## Missing

- Search by meaning, and claiming an author page
- A schedule for the daily refresh
- Papers from Indian journals outside PubMed (IJRH, CCRH)

## Next

1. Run `ingest` for the retraction notices, then `summarize` with the models the tests favour
2. Try "Delete my data" on the preview
3. Work through review findings

## To decide

- The public name and address. The name is set once, in `src/lib/brand.ts`
- Whether to run these tests automatically on each pull request. Nothing does at present

## Screens

Real papers, read-only mode. Taken before the current round of changes to the look. New ones follow with the rewritten summaries.

![Feed](docs/feed.jpg)
![Paper page](docs/paper.jpg)
![Search](docs/search.jpg)
![Explore](docs/explore.jpg)
![Feed in dark mode](docs/feed-dark.jpg)

<img src="docs/feed-phone.jpg" width="300" alt="Feed on a phone"> <img src="docs/paper-phone.jpg" width="300" alt="Paper page on a phone">
