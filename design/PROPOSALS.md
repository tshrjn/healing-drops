# Healing Drops: three design and UX proposals

Proposals only. Nothing in the live site (`index.html`, `treatments.html`, `news.html`, `research.html`, `assets/`, `scripts/`, `docs/`) was changed. Everything here lives in `design/`.

| Proposal | Canvas | Renders |
|---|---|---|
| 01 Apothecary Daylight | `01-apothecary-daylight.pen` | `renders/01-board-00.png` … `01-board-04.png` |
| 02 Botanical Atelier & Symptom Concierge | `02-botanical-atelier.pen` | `renders/02-board-00.png` … `02-board-04.png` |
| 03 Living Sketchbook & Moodboard Ecosystem | `03-living-sketchbook.pen` | `renders/03-board-00.png` … `03-board-04.png` |

Rebuild everything with `node design/build-proposals-pen.mjs --render` (or `--only=02 --render --boards=01,03`). Generators live in `design/scripts/`. The `.pen` files are deterministic: IDs come from a counter, so a rebuild with no code change gives a byte-identical file. Logo PNGs in `design/assets/` were rasterised from `assets/logo-*.svg`, because the pen.dev renderer does not draw SVG image fills.

Every fact on every board comes from the current site: the clinic name, Dr. Sheetal Jain's two degrees, the Shalimar Bagh address, the hours, both phone numbers, the email, `qr.drsheetaljain.com`, the 37 conditions and their illustrations, the guide text quoted in the modals, the WhatsApp default note from `consult-widget.js`, and the real headlines in `data/news.json` and `data/research.json`. Anything the clinic has not supplied is shown as a token (`INR · TBD`, `USD / GBP / AED · TBD`, "Registration no.: to be supplied by the clinic", "Portrait to be photographed in the clinic").

---

## 1. What the research says

### Sources and what each one taught us

**Hallmark (`nutlope/hallmark`)** gave us the review lens. It sets a Floor of 16 rules that can't be waived and about 80 Reflex gates, the defaults a model falls into. The ones that bite a homeopathy site:

- **Reflex #65, "the named look":** cream paper, a high-contrast serif and a terracotta accent. This is exactly where a wellness clinic drifts. Hallmark's fix order is to move the accent first, then the paper. All three proposals keep the brand's own green, royal blue and navy and never use clay.
- **Floor rule 9:** no eyebrows and no tracked capitals on labels. The current home page has six eyebrows, and seven `text-transform: uppercase` rules with letter-spacing up to `0.24em`.
- **Floor rule 10:** no middle-dot meta strings and no arrows glued to link text. The current site has "BHMS (NHMC, Delhi) · MD (NHMC, Lucknow) · Open Mon, Wed–Sun", "01 · SAFE & GENTLE", "Read guide →" four times, and "Browse all 37 conditions →".
- **Reflex #3:** rows of three identical icon tiles. The "Why Homoeopathy" section is one.
- **Reflex #85:** an email sign-up as the last section on a page whose job isn't subscribing. The home page currently ends on the HomeoHeals sign-up.
- **The booking pattern:** booking is opened from both the nav and the hero and repeated mid-page, and the page ends on hours, address and booking again.
- **Motion tokens:** 120, 220 and 420 ms. Ease-out is `cubic-bezier(0.16, 1, 0.3, 1)`. Exits run at 60–75% of the entry time. No bounce, and at most three motion primitives per page.
- **Themes used:**
  - **garden:** old-style figures at 160 px or more doing the work of a picture.
  - **dose:** DM Mono "pharmacy labels" and window light drifting across the page.
  - **atelier:** card stock, never a warm accent.
  - **loom:** ruled like a pattern book; indigo only as a band or a button; no radius, no shadow.

**inspomcp.dev** worked without a session ID. "Apothecary", "herbarium" and "moodboard" returned nothing; filtered health and editorial searches surfaced these:

- **Buly 1803:** the apothecary catalogue voice, and the "Skin concierge" naming.
- **Menkind:** a very lopsided hero (a huge serif on the left, a small paragraph and button on the right). Each professional shows their registration number in large type, which is a strong way to show credentials.
- **Function Health:** a full-width context strip above the nav.
- **frequencybreathwork:** thin elliptical rings used as a lens.
- **are.na:** price options as outlined cards with no filled buttons.
- **Market evidence:** across 24 health sites, about 46% use a plain sans for headlines and about 25% a classic serif.

**whichai.dev (and /motion):**

- Colour changes take 150 ms; overlays fade in over 300 ms.
- Hover-only controls are wrapped in `@media (hover: hover)` and stay visible on touch screens.
- Icon swaps run scale 0.75 and rotate −90° back to rest.
- Videos are `muted loop playsinline preload="none"`.
- It also showed what to avoid: `transition-all` on every card.

**arc.art:** the loop discipline that Proposal 01's hero is built on.

- An IntersectionObserver registers loops that are at least 25% visible.
- Only the loops nearest the middle of the viewport play.
- Everything pauses when the tab is hidden, and there is a motion toggle with `aria-pressed`.
- Every loop has a poster frame.
- Text is Atkinson Hyperlegible on near-black, in a column capped at 38 rem.

**vaishaliayurveda.com:**

- Stone and forest palette: `#e9e3e1`, `#2d372b`, `#141937`.
- Fraunces with Satoshi.
- A five-step journey numbered `(01)`–`(05)`.
- A philosophy section about treating the root, not the surface.
- What to avoid: an eyebrow on every section, a trust strip echoed three times, and a newsletter as the last section.

**drkanchancures.com (a Delhi BHMS peer):**

- Credentials come first.
- What to avoid: empty counters ("+ Happy Clients"), leftover template copy, and INR-only packages.
- It has no India vs. international split, which is a gap Healing Drops can own.

**pins-xi.vercel.app and Microsoft FreeHand:**

- **Pins:**
  - Card outlines are 2.5 px wobbly ink with uneven radii (`24 14 26 12`).
  - A watercolour block sits offset behind each card: mint `#7cc4a8`, coral `#f26450`, blue `#6f8fc4`, ochre `#e0b46c`.
  - Each source always gets the same wash colour.
  - Each card tilts `(hash % 5 − 2) × 0.4°` and straightens on hover.
  - The dark mode is a chalkboard.
- **FreeHand:**
  - A 26 px `#e3ebf6` grid.
  - Caveat over Newsreader.
  - A `#ffe872` highlighter at 55% height behind headings.
  - Pen red `#d92a5e`.

**Could not access:** carefree.com refused the connection, the whichai.dev/motion videos, and drkanchancures' `/meeting` page (rendered client-side).

### The current site, read through that lens

- **What it gets right:**
  - Real facts.
  - A single Consult Now action.
  - The two-piece header logo.
  - A thorough condition library.
  - A daily feed that is a real advantage over peer clinics.
- **Typography:** it uses three type families on the clinic pages (Cormorant Garamond, Fraunces, Plus Jakarta Sans), two of them display serifs doing the same job.
- **Labels:** six eyebrows with tracked capitals, plus middle-dot meta strings and glued arrows (Floor rules 9 and 10).
- **Layout:** the "Why Homoeopathy" section is three identical tiles (Reflex #3). The home page ends on a newsletter (Reflex #85), not on hours, address and Consult Now.
- **Treatments:** the condition cards are uppercase. All 37 headings are set in capitals, so they shout and are harder to scan.
- **Online consultation** is mentioned but not designed. An international visitor can't see how it works, what time it is in Delhi, or that fees differ.

---

## 2. Proposal 01: Apothecary Daylight

*Hallmark garden + dose, the vaishaliayurveda journey and arc.art loop discipline.* Canvas: `01-apothecary-daylight.pen`.

**The idea.** A sunlit dispensary. The page is oat paper that leans green (`#F5F1E4`), ink is herb-dark (`#0E2416`), and pharmacy green fills one thing only: Consult Now. The fill is `#13803A`, the brand's `#168A3C` deepened one step so white text reaches 5:1 (the brand green gives 4.4:1, just under AA). Headlines are Vollkorn, an old-style serif. Body copy is Hanken Grotesk. Every clinic fact (hours, address, phone, fees) is set in DM Mono and laid out like a dispensing label, so the facts patients need are the most legible thing on the page.

**Hero hook: the logo pours.**

- The bottle emblem is already a bottle pouring globules. The hero makes that literal.
- The emblem tilts inside an arched window, and a trail of globules falls into a small ripple pool.
- The loop runs 7.2 s.
- An IntersectionObserver starts it only when the arch is at least 25% visible and stops it off-screen or in a hidden tab.
- Under `prefers-reduced-motion` the still frame on the board is what renders.
- Two soft window-light bands cross the arch, the dose "window light" move, and drift over 90 s.

**Layout architecture.**

1. Context strip: in-clinic and online, Tuesday closed.
2. Nav: logo mark and wordmark as two images (46 px and 206 px, 14 px gap); Consult Now on the right.
3. Hero: a 74 px Vollkorn headline, one sentence, Consult Now, and an "Open today 10:00–13:00 17:00–20:00, Shalimar Bagh" label.
4. A ruled three-part trust strip (qualifications, how a first visit works, where to consult). It is text separated by hairlines, not icon tiles.
5. A 150 px old-style "37" as the illustration beside the four pillars.

**Key boards.**

- **Board 02** puts the whole consult decision on one screen:
  - The `(01)`–`(04)` journey, in the site's own words.
  - A "Consult from where you are" panel with an India / International switch.
  - The pharmacy-label hours card, Monday to Sunday with Tuesday closed.
  - The concierge open in its WhatsApp tab, holding the real default note.
- **Board 03:** the 37 illustrated cards in sentence case under pillar chips. The Asthma card has flipped into an 880 × 600 reading dialog: the card face is on the left, the guide text from `treatments.html` on the right, and a Consult Now that pre-fills "Asthma" in the note.
- **Board 04:** mobile home with a sticky "Open today" and Consult Now dock; the flipped guide as a full-height sheet; the concierge as a bottom sheet with the country code set to +44.

**Regional pricing UX.**

- The India / International switch is set from the phone country code the visitor picks, so there is no IP guessing and no prompt.
- Each consult mode is a ruled row with a fee token (`INR · TBD`, `USD / GBP / AED · TBD`).
- Below it, "Clinic hours in your time zone" converts IST for the visitor: London 04:30–07:30 and 11:30–14:30, Dubai 08:30–11:30 and 15:30–18:30.

**Motion signature.** One loop (the pour). Card flip at 420 ms (`rotateY` 0 to 180°, scaling into a `<dialog>`). Chips at 220 ms. Hover colour at 120 ms. Nothing else moves.

**Risks.** It is the safest of the three, and the most likely to be read as "nice clinic site". It relies on the DM Mono labels and the pour loop for character.

---

## 3. Proposal 02: Botanical Atelier & Symptom Concierge

*Hallmark atelier + loom, the Buly 1803 catalogue voice, Menkind's lopsided fold and the whichai motion lessons.* Canvas: `02-botanical-atelier.pen`.

**The idea.** A pattern book for a physician who listens.

- **Palette:** limewash ground (`#EEE9E1`), card stock (`#F7F4EE`), umber ink (`#22160E`).
- **Indigo:** the brand's royal blue, `#193E8A`, used only as a band or a button.
- **Shape:** square corners and hairline rules; no shadows on the page.
- **Type:** Libre Caslon Display for headlines, Libre Caslon Text for catalogue numbers, Hanken Grotesk for everything that works.

**Hero hook: the first question is in the fold.**

- The stock nav is replaced by a 300 px index rail on the left. The stacked logo sits at the top, nav items are ruled rows, and hours and Consult Now sit at the bottom.
- The headline "Care that begins by listening." is set at 150 px over three lines; a short paragraph and the two degrees sit in a ruled register beside it.
- Under that, an indigo band asks **"What brings you here?"** and offers six pathways: skin and hair; breath and immunity; mind, sleep and headaches; digestion and gut; women's health and hormones; long-term conditions.
- Picking one opens a cream panel with that pathway's condition illustrations and "Consult about skin and hair", which opens the concierge with the pathway already written into the note.
- Nothing is sent until the visitor presses Consult Now, and the band says so.

**Key boards.**

- **Board 02:**
  - A full-bleed umber band with an honest portrait placeholder (to be photographed in the clinic; no stock imagery).
  - The credentials as a register, the Menkind lesson: degree, postgraduate degree, registration number (a TBD token until the clinic supplies it), practice.
  - A "Three ways to consult" table: rows are where, how you meet, hours, follow-up and fee; columns are in the clinic, online in India, and online abroad.
  - The concierge open on its **Contact** tab, using the form fields already in `consult-widget.js`.
- **Board 03:** the herbarium. An index of all 37 on the left, numbered `01`–`37`, with the selected row tinted. Illustrations are matted like herbarium sheets ("No. 11, Eczema / dermatitis"). The selected sheet has turned over into a monograph with description, symptoms and what happens at the first consultation.
- **Board 04:** mobile editorial fold with the pathway list; a selected-pathway screen (indigo, four condition rows, sticky "Consult about skin and hair"); the Contact concierge carrying the pathway chip.

**Regional pricing UX.** The pricing lives in the comparison table, one column per mode. The international column is tinted so it reads as a first-class option rather than an afterthought. Fees are tokens. International hours read "Shown in your time zone", using the same IST conversion as Proposal 01.

**Motion signature.** Pathway select is a 220 ms fill and panel reveal. Herbarium flip is 420 ms in and 280 ms out. Hover is colour only, inside `@media (hover: hover)`. Reduced motion turns every transition into a cross-fade. There are no loops.

**Risks.** The index rail is a bold departure, and it needs a careful collapse below about 1100 px (to the top bar on board 04). The pathway grouping is a clinical claim about which conditions sit together, so Dr. Sheetal Jain should review it.

---

## 4. Proposal 03: Living Sketchbook & Moodboard Ecosystem

*Microsoft FreeHand + pins-xi + Carefree + Stink Studios, and the @HomHeals omnichannel engine.* Canvas: `03-living-sketchbook.pen`.

**The idea.** One brand in two registers, one feed behind both.

- **Clinic daylight:** Home, Treatments and Contact stay calm and sunlit: Fraunces headlines, Newsreader body, a navy Consult Now.
- **Sketchbook:** News, Research and HomeoHeals get the hand:
  - Caveat titles over a highlighter swipe.
  - Watercolour washes offset behind wobbly ink cards, with tape and tilt.
  - Doodles kept to icon size (Hallmark #80).
- **Chalkboard dark:** the same moodboard at night. Washes turn into chalk outlines on slate (`#1D2925`).

**Hero hook: the home page tears into the sketchbook.**

- The daylight fold keeps the site's own headline, "Gentle care for your family's health.", next to a taped polaroid of the bottle emblem captioned "Shalimar Bagh · open 10–1 & 5–8". A pen-red margin note says "closed Tuesdays!".
- A torn-paper edge opens onto grid paper: "Today on HomeoHeals" with four pinned items from the real feed and a taped sign-up card.
- The sign-up is mid-page, not the last section.

**Key boards.**

- **Board 02, News moodboard on paper:**
  - Notebook grid and the "Homoeopathy News" title with highlighter.
  - A Paper / Chalkboard toggle and tilted topic chips.
  - Four columns of pinned cards, each source keeping its wash colour, with a taped HomeoHeals card in the grid.
- **Board 03:** the same layout in chalkboard dark, with the **lab-notebook Research view** laid over it: graph paper, a red margin rule, punched holes, numbered PubMed entries, "Read on PubMed" and "Share to @HomHeals".
- **Board 04, the @HomHeals recap studio:**
  - A three-slide Instagram carousel at 1080 × 1350 (designed at 40%; export at 2.5×): cover, news, then research on chalkboard.
  - An X daily thread card at 1200 × 675.
  - A LinkedIn PubMed digest card at 1200 × 628.
  - The mobile News moodboard in two columns.
  - Every item is a real headline from `data/news.json` or `data/research.json`.

**News and social UX.** The feed that `scripts/build_feed.py` already writes can drive the recaps: the same items, the same source colours, the same tags. A small renderer could turn each morning's `digest.md` into the three formats, and the site and the social channels would always match. No new claims are written: recaps quote titles and link out, as the site already does.

**Regional pricing UX.** This proposal deliberately keeps Proposal 01's pharmacy-label pattern on the daylight pages. Pricing and hours are not the place for handwriting.

**Motion signature.** Cards settle from their tilt to 0° on hover (200 ms ease-out, inside `@media (hover: hover)`). The highlighter draws once (600 ms). The theme toggle cross-fades in 220 ms and remembers the choice. Reduced motion means no tilt and no draw-on.

**Risks.**

- It is the most expressive of the three and the easiest to overdo.
- The rule is: hand-drawn type never carries anything a patient must read twice.
- Caveat at small sizes fails, so it is kept to 22 px and up.
- The chalkboard needs its own contrast check per wash: chalk on slate is 12.6:1, chalk mint 10.2:1, chalk coral 7.3:1.

---

## 5. Cross-cutting systems

### Consult concierge (all three proposals)

- **Entry:** a floating bottom-right button. Every "Consult Now" in the page opens the same panel.
- **WhatsApp tab:** the default note from `consult-widget.js`, editable in place ("Tap to edit in place"). The topic line is pre-filled when the visitor comes from a condition or a pathway. A country-code select (`+91`, `+44`, `+971`, …) sits beside the phone field, and the button reads "Send on WhatsApp" to `+91 92054 29871`.
- **Contact tab:** name ("How may we address you?"), phone with country code, the concern ("Tell us gently what you are seeking care for..."), Delhi clinic or Online, and send. Email is offered as a fallback.
- **Behaviour:** the panel opens at 420 ms and closes at 280 ms. Focus is trapped inside a `<dialog>`, Esc closes it, and nothing moves when the message is sent.

### Regional pricing, three ways to show it

1. **Switch and rows** (Proposal 01): best when fees are few and the visitor's country is known from the phone code.
2. **Comparison table** (Proposal 02): best when modes differ in more than price (how you meet, hours, follow-up).
3. **Label card** (Proposals 01 and 03): a single dispensing-label card per mode, for mobile.

In every case, fees show as `INR · TBD` or `USD / GBP / AED · TBD` until the clinic publishes them, and international visitors see clinic hours converted from IST.

### Social recap formats (@HomHeals)

| Format | Native size | Board | Source |
|---|---|---|---|
| Instagram carousel, 3 slides | 1080 × 1350 | 03 / board 04 | top news item + top research item of the week |
| X daily thread card | 1200 × 675 | 03 / board 04 | first three headlines of the day |
| LinkedIn clinical digest | 1200 × 628 | 03 / board 04 | three newest PubMed items |

---

## 6. Comparison

| | 01 Apothecary Daylight | 02 Botanical Atelier | 03 Living Sketchbook |
|---|---|---|---|
| **Aesthetic** | Sunlit dispensary: green-leaning oat, Vollkorn, DM Mono labels | Pattern book: limewash, umber, indigo bands, Caslon, square rules | Two registers: daylight clinic plus ink-and-watercolour sketchbook and chalkboard |
| **Hero hook** | The logo pours: a viewport-gated globule loop | "What brings you here?" pathway finder in the fold | Torn-paper bridge from the clinic fold into today's pinned feed |
| **Motion signature** | One 7.2 s loop; flip 420 ms; chips 220 ms | No loops; 220 ms pathway reveal; 420 ms herbarium flip | Tilt settles on hover; highlighter draws once; theme cross-fade |
| **Regional pricing UX** | India / International switch from phone code, fee tokens, IST conversion | Three-column comparison table, international column tinted | Reuses the 01 label pattern on clinic pages |
| **Treatments UX** | 37 sentence-case cards; card flips into a two-part reading dialog | Index of 37 plus matted herbarium sheets; flips into a monograph | Not boarded: reuses the 01 flip dialog with sketch-card faces |
| **News / social UX** | Keeps the current News page | Archival, restrained Research view | Full moodboard, chalkboard mode, lab-notebook research, @HomHeals studio |
| **Best fit** | Fastest to ship; lowest risk; strongest at-a-glance trust | Best for new-patient conversion and international visitors | Best for audience growth and a recognisable daily brand |

### Recommended path: a hybrid of all three

1. **Clinic pages from 01.** Pharmacy-label facts, the one-loop pouring hero, the `(01)`–`(04)` journey, sentence-case cards that flip into the reading dialog.
2. **The question from 02.** Put "What brings you here?" directly under the 01 hero as the first interaction. Adopt the credentials register and the three-way comparison table on a Contact page.
3. **The media layer from 03.** News and Research become the sketchbook and chalkboard. The home page ends on hours, address and Consult Now, with HomeoHeals pinned mid-page. The @HomHeals studio is fed from the existing daily build.
4. **Shared rules.**
   - One Consult Now concierge.
   - At most two families per register: Vollkorn + Hanken on the clinic pages, Caveat + Newsreader on the media pages, DM Mono only for facts.
   - No eyebrows, no middle dots and no glued arrows.
   - Fees stay as tokens until the clinic publishes them.

**Before building, the clinic needs to supply:** fees for each mode and region, the registration number, a daylight portrait, and sign-off on the pathway groupings.
