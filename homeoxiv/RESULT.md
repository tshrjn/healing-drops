# HomeoXiv: result

Pull request: https://github.com/tshrjn/healing-drops/pull/19 (not merged)
Preview: https://homeoxiv-git-claude-adoring-ptolemy-yi27rp-ironlabs-ai.vercel.app

The site is built and runs. It currently shows the 51 real papers already in the Healing Drops feed. Those records hold only an excerpt of the abstract, with no authors, institutions or AI summaries. The full catalogue fills those in.

## Done

- Feed with New, Trending, Most starred, Most cited and Following. Filters for study type, year, institution, outcome, open access and topic. Papers that only mention homeopathy are left out of New and Most cited unless included with a filter
- Paper page with the AI summary beside the abstract, study facts, limits, citations, related papers, and a PDF reader where the licence allows it
- Search over papers, people and institutions. Pages for each author, institution and topic
- Accounts by email, stars, follows, threaded comments on a chosen passage, notifications, reports and moderation
- Dark mode, phone layout, keyboard shortcuts, share images, sitemap
- `ingest` and `summarize` scripts that build the catalogue ahead of time, so no page view calls a model

[FEATURES.md](FEATURES.md) has every feature with its status.

## Checked

| What | How |
|---|---|
| Rules, catalogue, community, sign-in | 115 tests, with a real Postgres and a local Better Auth server standing in for Neon Auth |
| Sign-up, code, reset, star, comment, reply, report, hide, delete my data | Driven through Chromium against that stand-in |
| Accessibility | Automated WCAG A and AA rules on 17 pages, in light and dark. One report remains, on the star button, and a hit test showed it to be a false alarm |
| Layout | 4 full cards at 1440x900, a full card on the first phone screen, no sideways scroll at 320px |
| No settings | A clean clone builds and runs read-only |

## Not checked yet

- Real Neon Auth: its emails, trusted domains, rate limits and account deletion
- The first full `ingest` and `summarize` runs. Summaries and institution pages have been seen only with invented test papers
- Questions about a paper against the live model
- Google sign-in, which is switched off

## Missing

- Changing your display name after sign-up
- Search by meaning, and claiming an author page
- A schedule for the daily refresh
- Papers from Indian journals outside PubMed (IJRH, CCRH)

## Next

1. Set `NEON_AUTH_COOKIE_SECRET` and the Neon Auth options listed in the [README](README.md), then try sign-up on the preview
2. Load the full catalogue and read a sample of summaries against their papers
3. Work through review findings

## To decide

- The public name and address. The name is set once, in `src/lib/brand.ts`
- Whether to run these tests automatically on each pull request. Nothing does at present

## Screens

Real papers, read-only mode.

![Feed](docs/feed.jpg)
![Paper page](docs/paper.jpg)
![Search](docs/search.jpg)
![Explore](docs/explore.jpg)
![Feed in dark mode](docs/feed-dark.jpg)

<img src="docs/feed-phone.jpg" width="300" alt="Feed on a phone"> <img src="docs/paper-phone.jpg" width="300" alt="Paper page on a phone">
