# Feature map

What a research hub like alphaXiv offers, and how each part maps to homeopathy research.

> alphaxiv.org is blocked in the environment this was written in. The left column comes from the project brief and general knowledge of the product, not from browsing it. It is a reference for features only. Name, look, text and assets here are Healing Drops' own.

P0 = needed for launch, P1 = next, P2 = later. ✅ built and checked, 🟡 built but not yet proven on the real service or data, ⬜ not built.

| Reference feature | Priority | How it works here | Status |
|---|---|---|---|
| **Feed** | | | |
| Tabs | P0 | New (default), Trending, Most starred, Most cited, Following. Trending and Most starred use real reader activity only, say that popularity is not evidence, and do not count accounts under a day old or suspended ones. Retracted papers are in New only. Where readers have done nothing yet, the newest trials stand there. No rank badges | ✅ |
| Cards | P0 | Title, one-line summary, institution, up to 3 authors, study type with a small mark for its design, sample size, journal, date, topics, and one picture. The picture is a figure of the paper where one may be shown. Otherwise it is a drawing of the study from facts we hold: one dot for a person, or for a round number of them, in separate blocks where the sizes of the compared groups are on record (59 papers), sheets for the studies of a review, and marks for animals, plants, cells and the topic. The comparison, the blinding and what the authors report stand below it. On a phone the title is shown whole. Star, comment, cite, copy link and the PDF work from the card | ✅ |
| Topics | P0 | 16 topics (10 conditions, 6 fields) with paper counts | ✅ |
| Filters | P0 | Study type, year (with “Since 2025”, “2021” and “2016”), institution, outcome, open access, has PDF, has figures, summary from the full paper, has discussion, topic. The institution field searches all 1,101 of them. Several study types and topics can be on at once, and “Clear all” ends them all. Each count is for the list on screen. Kept in the address, so a filtered view can be shared | ✅ |
| Passing mentions | P0 | Papers that only mention homeopathy in the abstract are left out of New, Most cited, followed topics and search, with a filter to include them. A search by a paper's own number finds it all the same. Author and institution pages show them with a label. Decided from title, journal, keywords and subject headings, never from the result | ✅ |
| Following feed | P1 | Papers from the authors, institutions and topics you follow | ✅ |
| RSS | P1 | *Ours.* The newest papers on the front page, a topic, an author or an institution. Each entry names the study type, marks an AI summary as one, and says that it is not medical advice. It takes the place of email alerts | ✅ |
| **Paper page** | | | |
| One-line summary with image | P0 | Marked “AI summary” or “From the abstract”, and never cut before the result. Charts and diagrams with an open licence and credit. A paper without one gets a flat, labelled drawing that nobody can take for a picture from the paper, and what we do not know is left out of it. No photographs of patients, nothing from case reports, nothing credited to someone else | ✅ |
| AI summary | P0 | Study type, sample size, blinding, comparison, primary outcome and result, then findings, limits, funding and conflicts, then question and methods. Precomputed, labelled as AI, beside the abstract. A second model compares every statement with the paper, and a summary that fails twice is left out. Dropped when the source changes. The top of the card says whether it was written from the full paper or from the abstract only. Where the second model still has a doubt, the card shows it in the model's words and does not call the summary checked (4 papers). The number of people is those randomised or, where nobody was, those analysed | ✅ on 1,245 papers, 174 of them from the full text |
| Result label | P0 | *Ours.* “Authors report no difference”, “a benefit” or “mixed results” on cards, pages and share images. One neutral colour, always beside the study type. Only for randomised trials and systematic reviews about homeopathy that have a comparison group, from a summary a second model has checked and whose label it did not question. The filter says that it is what the authors reported, and not whether the treatment works | ✅ on 165 papers, and 26 more are marked as unclear in the filter |
| How a trial was blinded | P0 | *Ours.* A randomised trial that was not double-blind against placebo says so beside its result, whatever the result was: “Open label”, “No placebo”, “Single-blind” or “Blinding not stated”. Its mark is grey, and green is left for the double-blind trials against placebo. A treatment study without a comparison group is called “Uncontrolled study” | ✅ on 37 of the labelled trials |
| Section bar | P1 | Summary, Abstract, Figures, Discussion and Related, with the current one marked. It stays under the header | ✅ |
| Original abstract | P0 | With its section headings | ✅ |
| Figures | P1 | Every chart and diagram that may be shown, with its number, caption, credit and licence. They open larger, with the arrow keys for the next one, and can be commented on | ✅ on 81 papers, 38 of them with more than one |
| PDF reader | P1 | In the site where the licence allows it, otherwise a link out. Loads only the parts a page needs. Contents where the file has them (131 of 192), page box, next and previous, fit width, whole page, full screen, zoom, search in the document, download, keyboard, star, cite and share. The heading takes two lines. The summary, the discussion or the details stand beside it and can be folded away, and on a phone one switch changes between them. A paper without a PDF here leads to its own page | ✅ |
| Marks in the PDF | P1 | A button in the margin and a shaded passage wherever a reader commented | ✅ |
| Comments on a passage | P0 | Select text in the summary, abstract or PDF, or pick the figure. The quote leads back to its place. It is kept only if those words are there, and PDF quotes are marked “Quoted by the reader” | ✅ |
| Questions about a paper | P1 | Signed-in readers, open full text or abstract, daily limit, no medical advice. Off until there is an API key | 🟡 never run against the live model |
| Related papers | P1 | By shared topics, authors and study type, each with its one-line summary, result, sample, first author and institution. Never a retracted one | ✅ |
| Study type explained | P0 | *Ours.* What each kind of study can and cannot show | ✅ |
| Retraction and preprint notices | P0 | *Ours.* On cards, pages, share images and copied citations, with a link to the retraction notice when the source names it. No summary, result, figure or PDF of a retracted paper is shown, its abstract is closed, it takes no new stars, and Cite warns first | ✅ |
| Trials with a retracted report | P0 | *Ours.* A paper on a trial whose other report was retracted says so and links to it. It has no result label, is left out of Trending, Most starred, Most cited and related papers, and comes last in other lists. The warning is also on its share image, in Cite, in the BibTeX and RIS files and in shared text. Found by the registration number that both print, or named by hand with a reason | ✅ on 3 papers |
| Funding and conflicts | P1 | *Ours.* In the summary card, above question and methods, in the authors’ own words, without the ethics and consent text that journals run together with them. On a phone, a long statement is cut to three lines with “Show all” | ✅ |
| No comparison group | P0 | *Ours.* Marked in the colour of a warning on cards, pages, search suggestions, share images and descriptions when nobody was treated differently. This includes a randomised trial whose groups all got the same. The green mark is for randomised trials only | ✅ |
| Who publishes this | P0 | *Ours.* “Not medical advice” and the clinic’s name under the heading of every page that shows research, and in the footer | ✅ |
| Citations | P1 | APA, AMA, Vancouver, BibTeX and RIS, all shown and to copy, and .bib and .ris files, from the paper or from its card. One button copies the BibTeX. The papers of a search, a topic, an author or an institution download as one file, up to the first 500, and so does the Library. Every form carries the warning of a retraction | ✅ |
| Copy the summary | P2 | *Ours.* With the reference, “AI-generated”, “Not medical advice”, the limits and any point the second model left open | ✅ |
| Share | P1 | Copy the link, the DOI, or the title with the summary line and link, or send it by email. The copied text says that the summary is by AI and warns of a retraction. No buttons or scripts of social networks | ✅ |
| **People and institutions** | | | |
| Author pages | P0 | Papers, institutions, co-authors, ORCID, and how many of the papers are retracted when any is. Pages without ORCID say they are name matches. An ORCID printed beside the wrong person is ignored. People the rules cannot join are joined by hand, with a written reason. No page implies the person joined | ✅ |
| Institution pages | P0 | From author addresses only. Each author is listed with the papers they wrote from there. Spellings, translations and old names of one place are joined, two places named in one address each have a page, and an address that names no institution is left out. The number of retracted papers stands beside the number of papers. Five companies that make or sell remedies are tagged “Remedy company”, with the words of the name or of a paper here that say so. Old addresses lead to the new page. Monograms, because we hold no rights to logos | ✅ |
| People | P1 | Every author by name, topic, number of papers or citations, with a Follow button. Citations count only papers on homeopathy that no retraction touches, and the page says that papers are cited to criticise as well. The count is labelled as a count, not a ranking | ✅ |
| Institutions | P1 | In the main menu. Every institution by name, country, number of papers or citations, with a Follow button. The filters apply as soon as they are changed. 7 of 1,101 have no country, because neither the name nor the address says one | ✅ |
| People to follow | P1 | Authors with the most papers here in the last two years | ✅ |
| Papers per year | P2 | A strip of bars on author and institution pages with papers from three years or more. Each bar opens its year. The arrow keys go from year to year and show the count | ✅ |
| Works with | P1 | Co-authors on author pages, partner institutions on institution pages | ✅ |
| Follow | P0 | Authors, institutions, topics, also from lists and from the paper itself | ✅ |
| Claim an author page | P2 | Needs ORCID sign-in | ⬜ |
| **Search** | | | |
| Papers, people and institutions | P0 | One box, or `/`. Suggestions while typing, marked matches, “Did you mean”, half-typed last word, PubMed, PMC and DOI numbers, initials such as CCRH. When no paper has every word of a question, the closest papers are shown and labelled as that. Each has at least one word that tells papers apart, such as the condition or the people, since “homeopathy”, “work” or “treatment” alone say nothing. Its card shows where that word stands. Plans of studies come after studies that fit as well. Retracted papers and passing mentions come lower. Author, institution and topic pages have a search of their own | ✅ |
| Commands | P2 | Ctrl K or ⌘K, also a button in the search box. It opens pages, stars, cites or discusses the paper on screen, changes the theme and searches | ✅ |
| By meaning | P2 | Needs an embedding provider to be chosen | ⬜ |
| **Community** | | | |
| Accounts | P0 | Neon Auth: email with a confirmation code, password reset. Google is off until it has its own credentials | 🟡 sign-up, sign-in, sign-out and password reset worked on the real service. “Delete my data” too: it signs the reader out, and the old email and password are refused. Not tried on the Vercel address itself |
| Star | P0 | One per reader. Private library | ✅ |
| Highlights and notes | P1 | Select a passage of the summary, the abstract or the PDF to highlight it, and write a note on it or on the whole paper. Only the reader sees them. Listed on the paper and in the Library, and erased by "Delete my data" | ✅ |
| Threads | P0 | Replies five levels deep, 50 to a page, oldest first with “Newest” and “Most helpful” to choose, helpful votes, a link to each comment, 15-minute edit window, delete, report | ✅ |
| Finish after sign-in | P0 | The button itself asks a signed-out reader to sign in, and their star or follow is completed on return. A comment or reply comes back as a draft in its own box, and only the reader can post it | ✅ |
| Notifications | P1 | Replies, and new papers from followed authors, institutions and topics. Each says what the reader follows that brought it | ✅ |
| Public profile | P1 | Name and comments only. Delete my data removes everything | ✅ |
| Change display name | P2 | On your own profile, up to 5 times a day | ✅ |
| Names that mislead | P0 | *Ours.* Nobody can be called by the doctor’s name, the site’s names, or as an editor, moderator or other staff, nor by a title with the doctor’s surname alone, such as “Dr Jain”, or by “Clinic Team”, in any spelling or look-alike letters we know of. It is checked when a profile is made, so it covers Google names too. Only accounts in `ADMIN_USER_IDS` can use them, and only those carry a staff label | ✅ |
| Moderation | P0 | *Ours.* Reports with a reason, hide and show again. “Unsafe medical advice” is one of the reasons, and those reports come first. A report keeps the comment as it was, so editing is closed until a moderator has looked, and deleting it does not empty the queue. A moderator can suspend an account, which hides its comments and leaves it able to read and to delete its data | ✅ |
| **Everywhere** | | | |
| Dark mode, phones, keyboard | P0 | No flash on load, 44px touch targets, `?` lists the shortcuts, among them `s`, `c`, `p` and `d` for star, cite, PDF and discussion, `y` to copy the link and `b` the BibTeX. On a phone, the header has a search button on every page without a search box of its own, and Star, Cite, Copy link, Share and Discussion stay at the bottom of a paper | ✅ |
| Safety | P0 | *Ours.* Scripts run only with a one-time key per page, writes only from this site, daily limits per reader. 5 emails with a code or link an hour to one address, and 10 tries at a password in 15 minutes, counted without storing the address | ✅ |
| Refresh | P1 | `ingest`, `summarize` and `db:load`, by hand. The steps are in the README. No schedule yet | 🟡 |
| Checks on pull requests | P1 | *Ours.* Type check, tests with an empty Postgres and a build, without secrets | ✅ |

## Sources

| Source | Use | Status |
|---|---|---|
| Europe PMC | Main catalogue: metadata, abstracts, affiliations, citations, preprints | ✅ 1,508 papers collected |
| PubMed | Newest papers not yet in Europe PMC | ✅ part of the same run |
| PMC open-access bucket | Licence, figures, PDF, full text | ✅ checked on real articles |
| CORE | Theses and repository copies | ⬜ P2, needs an API key |
| IJRH, CCRH | Largest Indian output, much of it outside PubMed | ⬜ P1, needs a look at their terms and feeds |
| *Homeopathy* (Thieme) | Covered through PubMed | ✅ |
