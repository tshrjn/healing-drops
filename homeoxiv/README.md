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

Check a change with `npm run typecheck`, `npm run build` and `TEST_DATABASE_URL=postgres://... npm test`. Without `TEST_DATABASE_URL` the database tests are skipped. Pull requests run all three on GitHub (`.github/workflows/homeoxiv.yml`), with an empty Postgres and no secrets. That database is wiped, so never point it at a real one.

## Set up Neon Auth

1. Set `DATABASE_URL`, `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET`.
2. In the Neon console under Auth, turn on *Verify at Sign-up* with *Verification code*, and add the site's addresses as trusted domains.
3. Use your own email provider before opening to the public. The shared one is rate limited.
4. Leave `AUTH_GOOGLE` unset until Google has credentials of its own, with `{NEON_AUTH_BASE_URL}/callback/google` as the redirect address.
5. Sign up, then put your user id in `ADMIN_USER_IDS` to moderate at `/moderation`. That id also carries the staff label, and only then can its profile be given the doctor's or the site's name, under *Your name*. The reserved names are in `src/lib/brand.ts` and `src/lib/display-name.ts`.

Run `db:migrate` and `db:load` by hand, never from a build: previews and production share a database. When a change adds a migration, run `db:migrate` before or right after pushing it, because the new code needs the new columns.

## Launch step: limit how often one visitor can read

Do this before the site opens to the public. Writing has limits in the code, and so have the two heaviest things that anybody can ask for without an account: 300 searches in five minutes and 60 files of a list (`/export`) in ten minutes from one network (`LIMITS` in `src/auth/limits.ts`). They need the database and the secret of the sign-in service. All other reading has no limit, because the place for that is in front of the site, where a refused request costs nothing. In Vercel, open the project's Firewall, add a custom rule and publish it:

| Field | Value |
|---|---|
| Name | Reads per visitor |
| If | *Request path* starts with one of `/search`, `/export`, `/api/`, `/paper/`, `/topic/`, `/author/`, `/institution/`, `/people`, `/institutions` |
| Then | *Rate limit*, fixed window, 60 seconds, 300 requests, counted by IP address |
| When over the limit | *Too many requests* (429) |

A person who types in the search box asks for suggestions several times a second at most, and the PDF page fetches a file in parts, so do not go far below 300. Start with the action *Log* for a day to see who would be stopped, search engines above all.

## Fill the catalogue

```sh
npm run ingest                              # Europe PMC, PubMed and PMC open access. No key needed.
ANTHROPIC_API_KEY=... npm run summarize     # AI summaries, each checked by a second model, batch API
```

Both write `data/papers.ndjson`, and `ingest` writes the reference lists into `data/references.tsv`. Both can be stopped and run again: fetched pages and the running batch are remembered in `.cache/`.
Run them on the same machine, because `summarize` reads the full texts that `ingest` saves in `.cache/fulltext/`.
Try `npm run summarize -- --limit 20` first and read the results. `--writer` and `--checker` choose the models, and `--command` calls them through a program of your own instead of the API (see `scripts/ask.ts`).
Then `npm run db:load` copies the file into the database.

## Refresh it

### The weekly check

The workflow **HomeoXiv sources** (`.github/workflows/homeoxiv-sources.yml`) asks Europe PMC and PubMed every Monday, and puts what has changed in one pull request, on the branch `homeoxiv-sources`. It never pushes to `main`. It uses no secret and no paid model, so new papers go in without a summary. A new retraction stands in capitals in the title and first in the text, with a link to the notice.

- **It starts only once the workflow is on `main`.** GitHub runs schedules from the default branch and from no other. To run it at once, open *Actions*, *HomeoXiv sources*, *Run workflow*.
- **One setting has to be on:** *Settings*, *Actions*, *General*, *Workflow permissions*, *Allow GitHub Actions to create and approve pull requests*. The run says so when it is off. Leave the choice above it at read only, because the workflow asks for what it needs.
- GitHub starts no checks by itself on a pull request that an Action has opened, so the tests run in the workflow. When they fail on the new data, the pull request is still there, says so in its title, and the run is red.
- An open pull request is written anew by the next run. If somebody has added a commit to its branch, summaries for example, the run leaves the branch alone, turns red and says what it found.
- After merging, run `npm run db:load`. Until then readers see the old list, and /about the old date.
- The diff shows only what a source has changed. `writePapers` corrects every value by the same rules as `readPapers`, and writes the fields in one order, so a check that finds nothing new changes only the date in `data/sources.json`. When a rule in `src/lib/` changes, the next check also shows the papers that it touches. The text of the pull request counts the changes by field.

"Sources last checked" on /about comes from `data/sources.json`, which `ingest` writes and `db:load` copies into the database. It is the day of the oldest answer that the run used, not the day of a build. Beside it stands the number of papers that neither source could tell anything about, because the searches no longer list them and they have no PubMed number or PubMed does not know it.

**Reference lists.** `data/references.tsv` holds one paper per line, with tabs between its id, the papers here that it cites, and its whole list as JSON. A list comes from the open-access full text where there is one, and otherwise from Europe PMC, which is asked once for each paper without a list, and again while the paper is less than a year old. The first run with this code asks for about 1,150 of them. The site reads the file from the build, so new lists show after the next deployment and need no `db:load`.

### By hand

To bring in new papers, corrections and retractions, and to write the summaries of new papers:

1. `npm run ingest`. Papers already in the file stay and are updated. A summary is dropped when its paper's title, abstract or retraction status has changed.
2. `npm run summarize -- --dry-run` says how many papers have no checked summary, and the same without `--dry-run` writes them. Papers that have one are left alone.
3. Look at the change in `data/papers.ndjson`, which holds one paper per line, and at `data/summary-checks.json`, which says what the checker objected to. Commit them with `data/sources.json` and `data/references.tsv`.
4. `npm run db:load`. Readers see the new list within half a minute, or a minute for a search, and the site needs no new build.

### What a load changes

The file decides what the site shows. A paper that has left it is hidden everywhere at the next load, and its stars and comments are kept in case it comes back. If more than 10 papers or 2% would be hidden, the load stops and changes nothing, because that usually means a broken file. `npm run db:load -- --allow-removals` does it anyway.

**To take a paper out for good**, add its id and the reason to `src/lib/removed.json`, for example `{ "12345678": "Not about homeopathy" }`, and run `db:load`. Later runs of `ingest` then leave it out too. A retracted paper is not taken out: it stays, with a notice.

Two records of one paper (same DOI and same title) become one. The other id leads to it, and stars and comments move with it. Addresses of institutions and authors whose name or grouping changed lead to the new page as well.

## The reference

`src/reference/` holds the remedy pages, Kent's repertory, the paper notes, the newsletter and the evidence page. The routes in `src/app/` only pass data to it. None of it needs a database or a key.

- `data/reference/`: 30 remedies from Boericke, 55 paper notes, and the chapter headings.
- `public/reference/repertory/`: one file per Kent chapter, loaded by the browser when it is needed. **This data is under the GNU GPL v3**, unlike the rest of the app. `NOTICE.txt` beside it has the credits and what was changed. Keep both files with the data.
- `src/reference/release.ts`: set `REFERENCE_REVIEWED` to `true` after an editor has reviewed the pages. Until then they carry `noindex` and stay out of the sitemap.
- A new newsletter issue needs an entry in `ISSUES`, a component beside `IssueOne` and a route under `src/app/newsletter/`. Email sign-up is not connected.

`tests/reference.test.tsx` renders every page and checks its links, its rubric numbers, the notice on each remedy and that no dose is printed.

## What gets in

- **Every paper that matches, whatever it concludes.** The news feed on the main site filters out critical coverage. This catalogue does not, because a research index that hides null results, criticism or retractions would mislead readers.
- **Figures** only under CC0, CC BY or CC BY-SA, with licence and credit stored. NonCommercial licences are excluded because the site belongs to a clinic. Patient photographs, scans and figures credited to third parties are skipped. Every figure of a paper that passes is kept: the first in `figure`, the others in `moreFigures`.
- **PDFs** open inside the site only under CC0, CC BY, CC BY-SA or CC BY-ND. Everything else links to the publisher or PMC.
- **Institutions** are read from the affiliation text. If none can be recognised, none is shown. Names that only a person can match, such as a hospital that was renamed, are listed in `src/lib/institution-names.json`.
- **Authors** share a page only on evidence: an ORCID, an institution or co-authors. People whom those rules cannot join were read by hand and are listed in `src/lib/same-authors.json`, each with the reason. A name in common is not a reason, and such pages say who may be the same person.
- **Summaries** use only the abstract or the open full text, and are never written from an excerpt.
