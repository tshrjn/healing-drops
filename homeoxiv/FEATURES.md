# Feature map

What a research hub like alphaXiv offers, and how each part maps to homeopathy research.

> alphaxiv.org is blocked in the environment this was written in. The left column comes from the project brief and general knowledge of the product, not from browsing it. It is a reference for features only. Name, look, text and assets here are Healing Drops' own.

P0 = needed for launch, P1 = next, P2 = later. ✅ built and checked, 🟡 built but not yet proven on the real service or data, ⬜ not built.

| Reference feature | Priority | How it works here | Status |
|---|---|---|---|
| **Feed** | | | |
| Tabs | P0 | New (default), Trending, Most starred, Most cited, Following. Trending and Most starred use real reader activity only, say that popularity is not evidence, and leave out accounts under a day old. No rank badges | ✅ |
| Cards | P0 | Title, one-line summary, institution, up to 3 authors, study type with a small mark for its design, sample size, date, and a figure where one may be shown. Star, copy link and comment work from the card | ✅ |
| Topics | P0 | 16 topics (10 conditions, 6 fields) with paper counts | ✅ |
| Filters | P0 | Study type, year, institution, outcome, open access, topic. Each count is for the list on screen. Kept in the address, so a filtered view can be shared | ✅ |
| Passing mentions | P0 | Papers that only mention homeopathy in the abstract are left out of New, Most cited and followed topics, with a filter to include them. Search and author and institution pages show them with a label. Decided from title, journal, keywords and subject headings, never from the result | ✅ |
| Following feed | P1 | Papers from the authors, institutions and topics you follow | ✅ |
| **Paper page** | | | |
| One-line summary with image | P0 | Marked “AI summary” or “From the abstract”, and never cut before the result. Charts and diagrams with an open licence and credit. A paper without one gets the full width and no stand-in picture. No photographs of patients, nothing from case reports, nothing credited to someone else | ✅ |
| AI summary | P0 | Study type, sample size, blinding, comparison, primary outcome, result, limits, question, methods, findings. Precomputed, labelled as AI, beside the abstract. A second model compares every statement with the paper, and a summary that fails twice is left out. Dropped when the source changes | 🟡 174 written from full papers are checked and up. The 1,070 from abstracts are still the old ones, until their checked versions are loaded |
| Result label | P0 | *Ours.* “Authors report no difference”, “a benefit” or “mixed results” on cards, pages and share images. One neutral colour, always beside the study type. Only from a summary a second model has checked, and never for case reports, protocols, laboratory studies, commentary or reviews without a systematic search | ✅ on 18 papers so far. More follow with the checked summaries |
| Section bar | P1 | Summary, Abstract, Figure, Discussion and Related, with the current one marked. It stays under the header | ✅ |
| Original abstract | P0 | With its section headings | ✅ |
| PDF reader | P1 | In the site where the licence allows it, otherwise a link out. Loads only the parts a page needs. Page box, zoom, star, cite, share, and the summary or the discussion beside it | ✅ |
| Marks in the PDF | P1 | A button in the margin and a shaded passage wherever a reader commented | ✅ |
| Comments on a passage | P0 | Select text in the summary, abstract or PDF, or pick the figure. The quote leads back to its place. It is kept only if those words are there, and PDF quotes are marked “Quoted by the reader” | ✅ |
| Questions about a paper | P1 | Signed-in readers, open full text or abstract, daily limit, no medical advice. Off until there is an API key | 🟡 never run against the live model |
| Related papers | P1 | By shared topics, authors and study type | ✅ |
| Study type explained | P0 | *Ours.* What each kind of study can and cannot show | ✅ |
| Retraction and preprint notices | P0 | *Ours.* On cards, pages, share images and copied citations, with a link to the retraction notice when the source names it. No summary, result or figure of a retracted paper is shown | ✅ |
| Funding and conflicts | P1 | *Ours.* In the summary card, in the authors’ own words, without the ethics and consent text that journals run together with them | ✅ |
| No comparison group | P0 | *Ours.* Marked on cards and pages when nobody was treated differently. The green mark is for randomised trials only | ✅ |
| Who publishes this | P0 | *Ours.* “Not medical advice” and the clinic’s name under the heading of home, search and topic pages | ✅ |
| Citations | P1 | APA, AMA, BibTeX, RIS | ✅ |
| **People and institutions** | | | |
| Author pages | P0 | Papers, institutions, co-authors, ORCID. Pages without ORCID say they are name matches. An ORCID printed beside the wrong person is ignored. People the rules cannot join are joined by hand, with a written reason. No page implies the person joined | ✅ |
| Institution pages | P0 | From author addresses only. Spellings, translations and old names of one place are joined, and an address that names no institution is left out. Old addresses lead to the new page. Monograms, because we hold no rights to logos | ✅ |
| People | P1 | Every author by name, topic, or number of papers, with a Follow button. The count is labelled as a count, not a ranking | ✅ |
| Institutions | P1 | Every institution by name, country or number of papers, with a Follow button | ✅ |
| People to follow | P1 | Authors with the most papers here in the last two years | ✅ |
| Works with | P1 | Co-authors on author pages, partner institutions on institution pages | ✅ |
| Follow | P0 | Authors, institutions, topics, also from lists | ✅ |
| Claim an author page | P2 | Needs ORCID sign-in | ⬜ |
| **Search** | | | |
| Papers, people and institutions | P0 | One box, `/` or Ctrl K. Suggestions while typing, marked matches, “Did you mean”, half-typed last word, PubMed, PMC and DOI numbers, initials such as CCRH. Retracted papers and passing mentions come lower | ✅ |
| By meaning | P2 | Needs an embedding provider to be chosen | ⬜ |
| **Community** | | | |
| Accounts | P0 | Neon Auth: email with a confirmation code, password reset. Google is off until it has its own credentials | 🟡 sign-up, sign-in, sign-out and password reset worked on the real service. “Delete my data” has not been tried there since it was changed |
| Star | P0 | One per reader. Private library | ✅ |
| Highlights and notes | P1 | Select a passage of the summary, the abstract or the PDF to highlight it, and write a note on it or on the whole paper. Only the reader sees them. Listed on the paper and in the Library, and erased by "Delete my data" | ✅ |
| Threads | P0 | Replies five levels deep, 50 to a page, helpful votes, 15-minute edit window, delete, report | ✅ |
| Finish after sign-in | P0 | A star or follow started while signed out is completed on return. A comment or reply comes back as a draft in its own box, and only the reader can post it | ✅ |
| Notifications | P1 | Replies, and new papers from followed authors and institutions | ✅ |
| Public profile | P1 | Name and comments only. Delete my data removes everything | ✅ |
| Change display name | P2 | On your own profile, up to 5 times a day | ✅ |
| Names that mislead | P0 | *Ours.* Nobody can be called by the doctor’s name, the site’s names, or as an editor, moderator or other staff, in any spelling or look-alike letters we know of. It is checked when a profile is made, so it covers Google names too. Only accounts in `ADMIN_USER_IDS` can use them, and only those carry a staff label | ✅ |
| Moderation | P0 | *Ours.* Reports, hide and show again | ✅ |
| **Everywhere** | | | |
| Dark mode, phones, keyboard | P0 | No flash on load, 44px touch targets, `?` lists the shortcuts. On a phone, search stays in the header, and Star, Cite, Copy link, Share and Discussion stay at the bottom of a paper | ✅ |
| Safety | P0 | *Ours.* Scripts run only with a one-time key per page, writes only from this site, daily limits per reader | ✅ |
| Refresh | P1 | `ingest`, `summarize` and `db:load`, by hand. The steps are in the README. No schedule yet | 🟡 |
| Checks on pull requests | P1 | *Ours.* Type check, tests with an empty Postgres and a build, without secrets | ✅ |

## Sources

| Source | Use | Status |
|---|---|---|
| Europe PMC | Main catalogue: metadata, abstracts, affiliations, citations, preprints | ✅ 1,507 papers collected |
| PubMed | Newest papers not yet in Europe PMC | ✅ part of the same run |
| PMC open-access bucket | Licence, figures, PDF, full text | ✅ checked on real articles |
| CORE | Theses and repository copies | ⬜ P2, needs an API key |
| IJRH, CCRH | Largest Indian output, much of it outside PubMed | ⬜ P1, needs a look at their terms and feeds |
| *Homeopathy* (Thieme) | Covered through PubMed | ✅ |
