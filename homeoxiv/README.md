# HomeoXiv

A research hub for homeopathy papers, part of [Healing Drops](https://drsheetaljain.com). Next.js, TypeScript, Tailwind, Postgres (Drizzle), Neon Auth.
The name is a working title. It is set once, in `src/lib/brand.ts`.

## Run it

```sh
cd homeoxiv
npm ci
npm run dev                                 # read-only, from data/papers.ndjson. No settings needed.
```

With a Postgres database, stars, follows and comments work too. `npm run auth:local` runs a stand-in sign-in service for local use, which keeps accounts in memory and lists the emails it would send at http://localhost:4100/mail.

```sh
export DATABASE_URL=postgres://user:password@localhost/homeoxiv
npm run db:migrate && npm run db:load
npm run auth:local -- http://localhost:3000 # in a second terminal. It prints NEON_AUTH_BASE_URL.
NEON_AUTH_BASE_URL=... NEON_AUTH_COOKIE_SECRET=$(openssl rand -base64 32) npm run dev
```

Every setting is described in `.env.example`. All of them are optional. All sign-in code is in `src/auth/`, so the provider can be changed there.

Check a change with `npm run typecheck`, `npm run build` and `TEST_DATABASE_URL=postgres://... npm test`. Without `TEST_DATABASE_URL` the database tests are skipped. That database is wiped, so never point it at a real one.

## Set up Neon Auth

1. Set `DATABASE_URL`, `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET`.
2. In the Neon console under Auth, turn on *Verify at Sign-up* with *Verification code*, and add the site's addresses as trusted domains.
3. Use your own email provider before opening to the public. The shared one is rate limited.
4. Leave `AUTH_GOOGLE` unset until Google has credentials of its own, with `{NEON_AUTH_BASE_URL}/callback/google` as the redirect address.
5. Sign up, then put your user id in `ADMIN_USER_IDS` to moderate at `/moderation`.

Run `db:migrate` and `db:load` by hand, never from a build: previews and production share a database. When a change adds a migration, run `db:migrate` before or right after pushing it, because the new code needs the new columns.

## Fill the catalogue

```sh
npm run ingest                              # Europe PMC, PubMed and PMC open access. No key needed.
ANTHROPIC_API_KEY=... npm run summarize     # AI summaries, Claude Haiku 5.5, batch API
```

Both write `data/papers.ndjson`. Both can be stopped and run again: fetched pages and the running batch are remembered in `.cache/`.
Run them on the same machine, because `summarize` reads the full texts that `ingest` saves in `.cache/fulltext/`.
Try `npm run summarize -- --limit 20` first and read the results.
Then `npm run db:load` copies the file into the database. A summary is dropped if its paper's title, abstract or retraction status has changed since it was written.

## The reference

`src/reference/` holds the remedy pages, Kent's repertory, the paper notes, the newsletter and the evidence page. The routes in `src/app/` only pass data to it. None of it needs a database or a key.

- `data/reference/`: 30 remedies from Boericke, 55 paper notes, and the chapter headings.
- `public/reference/repertory/`: one file per Kent chapter, loaded by the browser when it is needed. **This data is under the GNU GPL v3**, unlike the rest of the app. `NOTICE.txt` beside it has the credits and what was changed. Keep both files with the data.
- `src/reference/release.ts`: set `REFERENCE_REVIEWED` to `true` after an editor has reviewed the pages. Until then they carry `noindex` and stay out of the sitemap.
- A new newsletter issue needs an entry in `ISSUES`, a component beside `IssueOne` and a route under `src/app/newsletter/`. Email sign-up is not connected.

`tests/reference.test.tsx` renders every page and checks its links, its rubric numbers, the notice on each remedy and that no dose is printed.

## What gets in

- **Every paper that matches, whatever it concludes.** The news feed on the main site filters out critical coverage. This catalogue does not, because a research index that hides null results, criticism or retractions would mislead readers.
- **Figures** only under CC0, CC BY or CC BY-SA, with licence and credit stored. NonCommercial licences are excluded because the site belongs to a clinic. Patient photographs and figures credited to third parties are skipped.
- **PDFs** open inside the site only under CC0, CC BY, CC BY-SA or CC BY-ND. Everything else links to the publisher or PMC.
- **Institutions** are read from the affiliation text. If none can be recognised, none is shown.
- **Summaries** use only the abstract or the open full text, and are never written from an excerpt.
