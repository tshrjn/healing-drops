# Feature map

What a research hub like alphaXiv offers, and how each part maps to homeopathy research.

> alphaxiv.org is blocked in the environment this was written in. The left column comes from the project brief and general knowledge of the product, not from browsing it. It is a reference for features only. Name, look, text and assets here are Healing Drops' own.

P0 = needed for launch, P1 = next, P2 = later. ✅ built and checked, 🟡 built but not yet proven on the real service or data, ⬜ not built.

| Reference feature | Priority | How it works here | Status |
|---|---|---|---|
| **Feed** | | | |
| Tabs | P0 | New (default), Trending, Most starred, Most cited, Following. Trending and Most starred use real reader activity only and say so. No rank badges | ✅ |
| Cards | P0 | Title, one-line summary, institution, up to 3 authors, study type, sample size, date, image. Star, copy link and comment work from the card | ✅ |
| Topics | P0 | 16 topics (10 conditions, 6 fields) with paper counts | ✅ |
| Filters | P0 | Study type, year, institution, outcome, open access, topic. Kept in the address, so a filtered view can be shared | ✅ |
| Passing mentions | P0 | Papers that only mention homeopathy in the abstract are left out of New, Most cited and followed topics, with a filter to include them. Search and author and institution pages show them with a label. Decided from title, journal, keywords and subject headings, never from the result | ✅ |
| Following feed | P1 | Papers from the authors, institutions and topics you follow | ✅ |
| **Paper page** | | | |
| One-line summary with image | P0 | Marked “AI summary” or “From the abstract”, and never cut before the result. Charts and diagrams with an open licence and credit, or a drawn cover for the study type. No photographs of patients, nothing from case reports, nothing credited to someone else | 🟡 needs live summaries |
| AI summary | P0 | Study type, sample size, blinding, comparison, primary outcome, result, limits, question, methods, findings. Precomputed, labelled as AI, beside the abstract. Dropped when the source changes | 🟡 needs live summaries |
| Original abstract | P0 | With its section headings | ✅ |
| PDF reader | P1 | In the site where the licence allows it, otherwise a link out | ✅ |
| Comments on a passage | P0 | Select text in the summary, abstract or PDF, or pick the figure. The quote leads back to its place. It is kept only if those words are there, and PDF quotes are marked “Quoted by the reader” | ✅ |
| Questions about a paper | P1 | Signed-in readers, open full text or abstract, daily limit, no medical advice | 🟡 never run against the live model |
| Related papers | P1 | By shared topics, authors and study type | ✅ |
| Study type explained | P0 | *Ours.* What each kind of study can and cannot show | ✅ |
| Retraction and preprint notices | P0 | *Ours.* On cards, pages, share images and copied citations. No summary, result or figure of a retracted paper is shown | ✅ |
| Funding and conflicts | P1 | *Ours.* In the summary card, in the authors’ own words, without the ethics and consent text that journals run together with them |
| No comparison group | P0 | *Ours.* Marked on cards and pages when nobody was treated differently |
| Who publishes this | P0 | *Ours.* “Not medical advice” and the clinic’s name under the heading of home, search and topic pages | ✅ |
| Citations | P1 | APA, AMA, BibTeX, RIS | ✅ |
| **People and institutions** | | | |
| Author pages | P0 | Papers, institutions, co-authors, ORCID. Pages without ORCID say they are name matches. An ORCID printed beside the wrong person is ignored. No page implies the person joined | ✅ |
| Institution pages | P0 | From author addresses only. Spellings of one place are joined, and an address that names no institution is left out. Monograms, because we hold no rights to logos | ✅ |
| Follow | P0 | Authors, institutions, topics | ✅ |
| Claim an author page | P2 | Needs ORCID sign-in | ⬜ |
| **Search** | | | |
| Papers, people and institutions | P0 | One box, `/` or Ctrl K. Homeopathy and homoeopathy count as the same word | ✅ |
| By meaning | P2 | Needs an embedding provider to be chosen | ⬜ |
| **Community** | | | |
| Accounts | P0 | Neon Auth: email with a confirmation code, password reset. Google is off until it has its own credentials | 🟡 checked against a local stand-in only |
| Star | P0 | One per reader. Private library | ✅ |
| Threads | P0 | Replies five levels deep, 50 to a page, helpful votes, 15-minute edit window, delete, report | ✅ |
| Finish after sign-in | P0 | A star, follow or comment started while signed out is completed on return | ✅ |
| Notifications | P1 | Replies, and new papers from followed authors and institutions | ✅ |
| Public profile | P1 | Name and comments only. Delete my data removes everything | ✅ |
| Change display name | P2 | Chosen at sign-up, no way to change it yet | ⬜ |
| Moderation | P0 | *Ours.* Reports, hide and show again | ✅ |
| **Everywhere** | | | |
| Dark mode, phones, keyboard | P0 | No flash on load, 44px touch targets, `?` lists the shortcuts | ✅ |
| Daily refresh | P1 | `ingest`, `summarize` and `db:load` can run on a schedule. Not scheduled yet | 🟡 |

## Sources

| Source | Use | Status |
|---|---|---|
| Europe PMC | Main catalogue: metadata, abstracts, affiliations, citations, preprints | 🟡 first live run pending |
| PubMed | Newest papers not yet in Europe PMC | 🟡 first live run pending |
| PMC open-access bucket | Licence, figures, PDF, full text | ✅ checked on real articles |
| CORE | Theses and repository copies | ⬜ P2, needs an API key |
| IJRH, CCRH | Largest Indian output, much of it outside PubMed | ⬜ P1, needs a look at their terms and feeds |
| *Homeopathy* (Thieme) | Covered through PubMed | 🟡 |
