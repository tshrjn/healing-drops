# HomeoXiv

A research hub for homeopathy papers, part of [Healing Drops](https://drsheetaljain.com). Next.js, TypeScript, Tailwind, Postgres (Drizzle), Clerk.
The name is a working title. It is set once, in `src/lib/brand.ts`.

## Fill the catalogue

```sh
cd homeoxiv
npm ci
npm run ingest                              # Europe PMC, PubMed and PMC open access. No key needed.
ANTHROPIC_API_KEY=... npm run summarize     # AI summaries, Claude Haiku 5.5, batch API
```

Both write `data/papers.ndjson`. Both can be stopped and run again: fetched pages and the running batch are remembered in `.cache/`.
Run them on the same machine, because `summarize` reads the full texts that `ingest` saves in `.cache/fulltext/`.
Try `npm run summarize -- --limit 20` first and read the results.

## What gets in

- **Every paper that matches, whatever it concludes.** The news feed on the main site filters out critical coverage. This catalogue does not, because a research index that hides null results, criticism or retractions would mislead readers.
- **Figures** only under CC0, CC BY or CC BY-SA, with licence and credit stored. NonCommercial licences are excluded because the site belongs to a clinic. Patient photographs and figures credited to third parties are skipped.
- **PDFs** open inside the site only under CC0, CC BY, CC BY-SA or CC BY-ND. Everything else links to the publisher or PMC.
- **Institutions** are read from the affiliation text. If none can be recognised, none is shown.
- **Summaries** use only the abstract or the open full text, and are never written from an excerpt.
