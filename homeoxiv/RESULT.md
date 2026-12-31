# HomeoXiv: result

First version: https://github.com/tshrjn/healing-drops/pull/19, merged on 25 December 2026. Fixes after that come in pull requests of their own.
Preview: https://homeoxiv-git-claude-adoring-ptolemy-yi27rp-ironlabs-ai.vercel.app

The site is built and runs on the full catalogue: 1,508 real papers from 1980 to 2026, of which 1,385 are about homeopathy and 123 only mention it. They come from 1,107 institutions and 4,294 authors. 1,243 have an AI summary, and two more wait for a new one, because theirs did not say that another report of the same trial was retracted. The first versions had a problem: 40 of the 174 written from full papers were read against the papers, and 13 had something important wrong. All were then written again and checked by a second AI model, statement by statement. Later readings led to 79 more being written again, and all 79 passed the check. Another 14 were written again with the funding and conflicts on record.

## Done

- Feed with New, Trending, Most starred, Most discussed, Most cited and Following. Filters for study type, year, institution, journal, outcome, remedy company, open access, PDF, figures, summary from the full paper, discussion and topic, several at a time. Papers that only mention homeopathy are left out of New, Most cited and search unless included with a filter
- Paper page with the AI summary beside the abstract, study facts with the main result first, limits, citations and related papers
- One picture on every card: a figure of the paper where its licence allows it (81 papers), otherwise a drawing of the study from facts we hold, with dots for people, sheets for the studies of a review, and marks for animals, plants, cells and topics
- PDF reader where the licence allows it, with contents, search, page keys, fit width, whole page, full screen and download, the summary, discussion or details beside it, and marks where readers commented
- Links in the PDF work, and the page stands in the address. Selected text can be copied with its reference, from a PDF with the page number
- The citing papers in Europe PMC, the papers here that cite a paper (530 have one), and the reference list of 353 papers
- All charts and diagrams of a paper that the licence lets us show, with a larger view
- Cite and share from cards and papers, reference files for one paper, the papers of a list or the whole library, the summary as text with its reference, and RSS for the front page, topics, authors and institutions
- Command box on Ctrl K or ⌘K, with the actions of the paper on screen and its authors, institutions and topics
- Author and institution pages with years, citations, kinds of study and a strip of papers per year. The number beside a co-author leads to the joint papers
- Search over papers, people, institutions and topics, in the funding, the conflicts and the summary as well, with suggestions while typing, recent searches, exact words, OR, and “linde 1997” for a paper by its author and year. A question that fewer than ten papers match in full also shows the closest ones, under a heading of their own. Pages for each author, institution and topic, and lists of all people and institutions
- Accounts by email, stars, follows, threaded comments on a chosen passage, drafts that survive sign-in, notifications, reports, daily limits and moderation
- Reported comments stay in the queue as they were written, and a moderator can suspend an account, which then holds for its email address
- A line by the summary, and a mark on the card, when a maker of homeopathic medicines paid for the work, gave the medicine, employs an author, or is named in what an author declares (86 papers). It is also in shared text, the page description, the share image and the feed
- Names that could pass for the doctor, the site or its staff are refused, and only accounts named in the settings carry a staff label
- Retracted papers show no summary, figure or PDF, take no stars, and are kept out of the popular lists and related papers. A paper on a trial whose other report was retracted says so and takes no stars either
- “Not medical advice” and the clinic's name on every page that shows research
- A randomised trial that was open label, single-blind or without a placebo says so beside its result, and a treatment study without a comparison group is called “Uncontrolled study”
- Points that the second AI model still questions are shown in the summary, which then does not count as checked
- On a phone, the first paper starts about 250px from the top, below a row of conditions, the filters are in a sheet with a “Show 147 papers” button, and the PDF has the screen to itself while one scrolls down
- Dark mode, phone layout, keyboard shortcuts, share images, sitemap
- `ingest` and `summarize` scripts that build the catalogue ahead of time, so no page view calls a model

[FEATURES.md](FEATURES.md) has every feature with its status.

## Checked

| What | How |
|---|---|
| Rules, catalogue, community, sign-in | 699 tests, with a real Postgres and a local Better Auth server standing in for Neon Auth |
| Sign-up, code, reset, star, comment, reply, report, hide, delete my data | 40 steps driven through Chromium against that stand-in, plus 34 for private highlights and notes, 11 for drafts and PDF marks, 27 for names, the phone header, the section bar and the citation sheet, 29 for the PDF page and 35 for its contents, views and panel, 44 for the safety rules, 32 for citing, sharing, filters, figures, commands and keys, and 27 for the institution field, year bars, copying, list files and links to comments |
| Names, reports, suspension, order of comments | 21 more steps driven through Chromium with a writer, a reader and a moderator. Then 28 for a comment sent twice or after a lost answer, a very long comment, the first-day limit, a reader named like an author, a suspension that outlasts “Delete my data”, and 300 made-up addresses, which leave nothing in the cache |
| Search and phone | 44 steps driven through Chromium at 1440px and 390px: author and year, the closest list, kept filters, recent searches, the filter sheet, the sign-in bubble, the PDF bars, double tap, full screen and affiliations. The same author and year searches run as tests on the real catalogue, in memory and in Postgres. The height that a finger can hit was measured for the links on seven pages |
| PDF panel, commands, citations, library, headers | 62 steps driven through Chromium at 1440px and 390px, signed in and signed out: every tab beside the PDF, each new key, the sheets in full screen, the last citation form remembered, search and order in the library, an unfollow taken back, one notification read, the dark wait for a PDF, and no motion for a reader who asked for none |
| Search in the funding, conflicts and summaries | 63 searches on the real catalogue in a local Postgres, before and after. Median 6.9 and 6.6 ms, slowest twentieth 21.5 and 21.3 ms. The index grew from 2,400 to 2,616 kB. 49 of the 63 first results stayed, and 418 of 457 among the first ten. “Carstens” went from no paper to 5, “Weleda” from none to 8 |
| Links in the PDF, the page in the address, copying a quote | 30 steps driven through Chromium, wide and on a phone, on a real paper: a link inside goes to its place and there is a way back, one to elsewhere opens a tab that has no hold on this page, a drag that starts on a link selects the words and does not follow it, `?page=5` opens page 5, a reload stays there, and the Back button lands on the page that was left |
| Numbers that lead to papers | On one author page and one institution page, each of the 30 numbers beside a co-author, author or partner was followed, and the list had as many papers. The file of a filtered list had its 33 papers. Each part of the section bar was marked when pressed |
| Lists of discussions | With invented comments in a throwaway database: four comments by one reader count once, a paper with a comment only from an account in its first day is left out, and Explore shows neither words nor names |
| Way past the filters | With the Tab key, the first paper came after 58 stops on the front page, 42 of them filters. With “Skip to papers” it is 14, and 25 or 26 on author and institution pages |
| PDF page with the contents open | At 1440px the page of the PDF was 576px wide and is now 736px, and 960px without the contents. The program that draws the PDF is fetched once |
| Cards from before a load | The new code ran on a database filled by the old code: 26 pages and files opened without an error, and three filtered lists had the same papers in number. Until the load, cards look as they did: the new “Remedy company” marks, the second caveat, the corrected “No comparison group”, the pictures without flow charts, and search in the funding, conflicts and summaries are missing |
| Sizes of letters | Eight in use where there were sixteen. A test keeps others out |
| The PDF on a phone | Two style rules made the browser look at the whole page again for each word of the PDF, 11 seconds of work in all. It is 0.6 now, and a test keeps such rules out. The Tab key in the bars at the top scrolled the page by 430px at a time, on every page. It no longer moves |
| A database that drops connections | A small go-between dropped them on purpose. A lost read or a failed connection is tried once more, a write never is. How the site behaves without its database is in “Database down” below |
| Accounts on the real sign-in service | Names of the doctor and the clinic are refused. One email with a code at sign-up, and one at a sign-in that is not confirmed yet. The tenth wrong password blocks the address for 15 minutes. A star asked for before signing in is in the Library afterwards. After “Delete my data”, the old email and password are refused |
| Two things at one moment | Erasing an account while others were answering it failed in 11 of 12 rounds, and two readers who had marked each other's comments and erased their accounts at once failed in 33 of 80. Every step now takes its locks in one order, and 65 rounds of both run in the tests without one wait in a circle. Should one happen all the same, it is run again, three times at most, and written to the log |
| Limits | 600 edits of a note went through in a row before, and now 499 and the first writing of it. Taking back stars, follows and marks has a limit of 1,000 a day. With every limit used up, a note, a comment and the account can still be deleted |
| Spelling | “homeopaty” found 5 papers in Postgres and offered nothing. Now a word that stands nowhere in the catalogue brings “Did you mean”, however much was found. 8 slips and 10 right words are tried on the real catalogue, in memory and in Postgres, with the same answers |
| The file of a list | 500 references read 2.8 MB from the database, for every visitor. Now 0.35 MB, once for each load. The file is the same, letter for letter |
| The weekly check of the sources | The real `ingest` script against invented answers: a retraction of a paper that had left the lists is found, and the day is that of the oldest answer used. The pull request script ran against a Git server in a folder and a stand-in for `gh`: opened, updated, left alone after somebody else's commit, and refused by the setting. The first run against the live sources, by hand, found no new paper and no new retraction, and could look up every paper. Its diff had about 350 changed lines, though, most of them only because `ingest` wrote values that are corrected on reading. Now it writes the corrected ones: the same answers give the same file, and one more citation changes one line |
| Without scripts, without figures | Seven kinds of page have the same place, height and number of cards with scripts off as with them on, at 1440px and 390px. With the figure server refusing or answering “not found”, 20 of 20 cards show the drawing and nothing moves |
| A slow line | With saving slowed to 1.5 seconds and the refresh of the page to 2.5 more, Star, Follow and Helpful show a press within 10 ms. An edited or deleted comment and a highlight show it once they are saved. Before, most of these took 4 seconds |
| Accessibility | Automated WCAG A and AA rules on 18 pages, in light and dark, wide and phone, and on 55 states of the newest pages and controls: one report. Links inside a PDF are only as high as the printed line, which the rules find too small for a finger. They stay, because larger ones would lie over the next line |
| Real pages | 287 pages of the full catalogue opened in Chromium, with and without the database: no page errors. This includes all 113 papers with more than 10 authors |
| Figures | All 170 that pass the rules, on 81 papers, were looked at. They are charts, diagrams and flow charts. For the first figure of each paper, the rules drop 48 of the 115 shown before, among them photographs of patients, a portrait and a map by someone else |
| New summaries | 25 of the 174 were drawn at random, leaving out the 40 read before, and read against the full papers. None had anything important wrong and 10 had small gaps. The 13 that were wrong before were read again: none is now, and 6 have small gaps. A sample of 25 still allows for up to about 1 in 10. The 79 written again last were all read: no wrong number and no overstated result. One result label was wrong and is corrected: a review of herbal and homeopathic arnica together, which gives no result for homeopathy alone. The readers were AI models of the same family as the checker, and every objection was then looked up in the paper |
| Result labels and retractions | Opened in Chromium with the real catalogue: result labels stand only on randomised trials and systematic reviews about homeopathy with a comparison group. The 5 retracted papers show the notice and no summary, and 3 link to the journal's own notice. None was found for the other 2 |
| Conflict statements | 215 of 682 changed when ethics, consent and key messages were taken out. Ten more had a heading run into the text. A search of the result found none left |
| Speed | The home page went from 10 database queries to 1 on a repeat view, and a load clears the copy within half a minute. On a slowed line, the first PDF page of the largest file tried went from 7.4 to 2.8 seconds, and others take about 2 |
| Loading the catalogue | From a database 200 ms away, a load takes 10 seconds when 236 institutions have moved and 6 when little has changed. The version before took minutes, one round trip for each page that moved. A reader who stars a changing paper meanwhile waited 2.2 seconds at most, and before for the whole load. Both versions leave the same data in every table |
| Attack paths | Null bytes in addresses gave a server error on seven pages and now give “not found”. The content policy is on, and all 287 pages above run under it |
| Long discussions | 2,000 replies in one chain load in under a second. Before, 900 crashed the browser tab |
| Numbers of people | The number on every card was compared with the numbers in its summary. 32 counted people who were only recruited or enrolled, or belonged to another study, and were corrected by reading the summary's own account of who was randomised or analysed. A test now holds every paper to this. 50 papers give only the number analysed, or fewer than joined, and now say “analysed”. For 8 of these, the number stood only in the text |
| Study types | The title of every paper labelled as a trial was read, and its text checked for plant and animal subjects. All 164 are studies in people. Retraction notices, plant and animal experiments no longer count as trials |
| Institutions | All 1,286 names were read. Spellings, translations and old names of one place now share a page, which leaves 1,099. Bodies that only sound alike stay apart. 15 addresses that named two places were split later, and all but 7 of the 100 missing countries were filled in from the printed address or the name |
| Authors | 113 names had more than one page, 259 pages in all. The papers behind them were compared by hand. 72 people were joined, each with a written reason, and 34 names keep two pages because nothing shows that they are one person |
| Old addresses | In a test load, 236 old institution addresses, the addresses of joined authors and one duplicate paper led to the new page. Stars, comments and follows move with them |
| Papers that leave | A paper that leaves the list is hidden everywhere and comes back with its stars and comments. A load that would hide many papers stops |
| Database down | Postgres was stopped under the running site. Before, nearly every page answered with a server error. Now every page to read, the files, the feed and the share images come from the papers file that ships with the build. A bar says that accounts, stars and comments are unavailable, no unknown count is shown as zero, and a pressed star says that nothing was saved. When the database returns, the site uses it again within seconds. One page for each running copy of the server can still fail, when the database dies within two seconds of its last answer |
| Limits on reading | 300 searches in five minutes and 60 files in ten minutes from one network. The 61st file was refused with a page that says when to come back, and searches went on. While the database is away nothing is counted |
| Same name, one journal | Two papers in one journal by the same name are joined only when they name no institution and no other author. That rule now joins 29 papers of 10 people, all read by hand, where it joined 55 before, some of them wrongly |
| Layout | 4 cards at 1440x900, a full card on the first phone screen, no sideways scroll at 320px on 18 pages. On 60 papers on a phone, the first words of the summary, or of the abstract, stand 658px from the top at the median |
| Drawings | Worked out for all 1,427 papers without a figure. None is empty. 503 show a number of people or studies, 133 say that the work was done in animals, plants or cells, and 59 show the compared groups |
| Name search | Without an index it takes under 1 ms for 4,294 authors and 1,107 institutions on a local Postgres, so none was added |
| No settings | A clean clone builds and runs read-only |

## Not checked yet

- Sign-in on the Vercel address itself
- Most of the 1,071 summaries written from abstracts, by anyone but the checker
- Questions about a paper against the live model
- Google sign-in, which is switched off
- The reference lists from Europe PMC for the papers without a full text here. Its answer for one paper has the expected form and its count of citing papers works, but the full run comes with the first weekly check, and nobody has opened its page of citing papers in a browser yet
- The weekly check on GitHub itself. Its first run by the clock is on Monday 28 December 2026

## Missing

- Search by meaning, and claiming an author page
- Summaries for the papers that the weekly check brings, which cost money, and the load after it. Both are done by hand
- Papers from Indian journals outside PubMed (IJRH, CCRH)

## Next

1. Work through review findings
2. At launch, set the firewall rule *Reads per visitor* (see the README), and allow Actions to open pull requests

## To decide

Before the site opens to readers:

- When to open the site to everyone. The production version is built, with accounts on. By the protection setting that the project had before the merge, it stays behind Vercel login until a custom domain is added or protection is turned off
- The public name and address. The name is set once, in `src/lib/brand.ts`, and the address in `NEXT_PUBLIC_SITE_URL`
- Who moderates. Comments appear at once and are not read beforehand, so somebody has to look at reports at `/moderation`. A suspension also holds when the person deletes their account and signs up again with the same email address. With another address they start anew, so it stops a nuisance and not a determined one. That person's account goes into `ADMIN_USER_IDS`
- Which email provider sends the confirmation codes. The shared one that comes with Neon Auth is limited in number
- Whether the few lines about privacy on the About page are enough. There is no separate privacy policy and there are no terms of use, and the site keeps names, email addresses and comments
- Who reads and merges the weekly pull request and runs the load, and who pays for the summaries of new papers

Can wait:

- Questions to an AI about a paper. This needs an API key and costs money for every question. It is off
- Sign-in with Google, which needs credentials of its own. It is off

## Screens

Real papers, read-only mode.

![Feed](docs/feed.jpg)
![Paper page](docs/paper.jpg)
![Search](docs/search.jpg)
![Explore](docs/explore.jpg)
![Feed in dark mode](docs/feed-dark.jpg)

<img src="docs/feed-phone.jpg" width="300" alt="Feed on a phone"> <img src="docs/paper-phone.jpg" width="300" alt="Paper page on a phone">
