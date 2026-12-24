# Feature map

What a research hub like alphaXiv offers, and how each part maps to homeopathy research.

> alphaxiv.org is blocked in the environment this was written in. The left column comes from the project brief and general knowledge of the product, not from browsing it that day. It is a reference for features only. Name, look, text and assets here are Healing Drops' own.

P0 = needed for launch, P1 = next, P2 = later. Status: ✅ built, 🟡 partly, ⬜ not built.

| Reference feature | Priority | How it works here | Status |
|---|---|---|---|
| **Feed** | | | |
| Hot, New, Top, Likes tabs | P0 | Hot: activity, citations and recency. New: by date. Most cited: by citations. Most upvoted: by reader votes, shown only once accounts are on | ⬜ |
| Trending topics | P0 | 16 topics (10 conditions, 6 fields) with paper counts | ⬜ |
| Filters: topic, date, organisation | P0 | Topic, date, **study type**, open access; institutions have their own page and feed | ⬜ |
| Following feed | P1 | Papers from the authors, institutions and topics you follow | ⬜ |
| **Paper page** | | | |
| One-line TL;DR with image | P0 | TL;DR naming study type and sample size; open-licence figure or a generated cover | ⬜ |
| AI overview | P0 | Question, method, reported findings, limitations. Precomputed, labelled as AI, linked to the source | ⬜ |
| Abstract | P0 | Full abstract with its section headings | ⬜ |
| PDF viewer | P1 | In the site where the licence allows it, otherwise a link out | ⬜ |
| Comments on a passage | P1 | Select text in the PDF and comment; the quote links back to its page | ⬜ |
| Chat with the paper | P1 | Signed-in readers, open full text or abstract, daily limit, no medical advice | ⬜ |
| Related papers | P1 | By shared topics, authors and study type | ⬜ |
| Study type explained | P0 | *Ours.* What a case report or a trial can and cannot show | ⬜ |
| Retraction and preprint notices | P0 | *Ours.* Shown on every card and page | ⬜ |
| Copy citation, BibTeX, link | P0 | Plain citation, BibTeX, RIS, link | ⬜ |
| **People and organisations** | | | |
| Author profiles | P0 | Papers, institutions, co-authors, ORCID where known | ⬜ |
| Organisation pages with logos | P0 | Papers, people, country. Monograms, because we hold no rights to logos | ⬜ |
| Follow | P0 | Authors, institutions, topics | ⬜ |
| Claim an author profile | P2 | Needs an ORCID sign-in | ⬜ |
| **Search** | | | |
| Keyword | P0 | Postgres full text. Treats homeopathy and homoeopathy as the same word | ⬜ |
| People and organisations | P0 | Same search box | ⬜ |
| Semantic | P2 | pgvector. Needs an embedding provider to be chosen; Claude has no embeddings endpoint | ⬜ |
| **Community** | | | |
| Accounts | P0 | Clerk | ⬜ |
| Upvote, save | P0 | Private library | ⬜ |
| Threads with votes | P0 | Replies, votes, edit window, delete, report | ⬜ |
| Notifications | P1 | Replies, and new papers from followed authors and institutions | ⬜ |
| Public profile | P1 | Name and comments. Saved papers stay private | ⬜ |
| Moderation | P1 | *Ours.* Reports, and admins who can remove comments | ⬜ |
| **Everywhere** | | | |
| Dark mode, mobile, keyboard | P0 | | ⬜ |
| Daily refresh | P1 | `ingest`, `summarize` and `db:load` can run on a schedule; not scheduled yet | 🟡 |

## Sources

| Source | Use | Status |
|---|---|---|
| Europe PMC | Main catalogue: metadata, abstracts, affiliations, citations, preprints | 🟡 written, first live run pending |
| PubMed | Newest papers not yet in Europe PMC | 🟡 written, first live run pending |
| PMC open-access bucket | Licence, figures, PDF, full text | ✅ checked on real articles |
| CORE | Theses and repository copies | ⬜ P2, needs an API key |
| IJRH, CCRH | Largest Indian output, much of it outside PubMed | ⬜ P1, needs a look at their terms and feeds |
| *Homeopathy* (Thieme) | Covered through PubMed | 🟡 |
