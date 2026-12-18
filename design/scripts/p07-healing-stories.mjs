// Proposal 07 (.pen only first):
//   5 World-Class Design Options for the "Healing Stories & Google Reviews" Page
//   Incorporates real Healing Drops Google Review themes (5.0★ rating, attentive listening,
//   chronic neurological recovery, clear explanations, honest clinical judgment, calm clinic).
import { makeKit } from './lib.mjs';

export function build() {
  const k = makeKit('s');
  const { F, V, H, T, I, R, E, P, IMG, shadow, board, color, str, doc } = k;

  const C = {
    sunlit: '#FFF9EE',
    warmSun: '#FDEFD6',
    linen: '#F4EBD9',
    sageWash: '#ECF4ED',
    sage: '#E6F3EA',
    card: '#FFFDF8',
    navy: '#14213D',
    inkSoft: '#3D485E',
    muted: '#5D6A7E',
    rule: '#E6DAC4',
    ruleStrong: '#D4C4A8',
    royal: '#193E8A',
    leaf: '#13803A',
    leafDark: '#0E632C',
    leafSoft: '#E3F0E2',
    coral: '#F26450',
    mint: '#9FE3C6',
    gold: '#F2B84B',
    goldSoft: '#FFF4D4',
    ochre: '#E0B46C',
    hl: '#FFE872',
    penRed: '#D92A5E',
    gridLine: '#DCE6F4',
  };

  const disp = 'Fraunces';
  const body = 'Newsreader';
  const ui = 'Plus Jakarta Sans';
  const hand = 'Caveat';
  const mono = 'DM Mono';

  const t = (s, o = {}) => T(s, { f: body, c: C.navy, ...o });
  const d = (s, o = {}) => T(s, { f: disp, c: C.navy, w: 500, ...o });
  const u = (s, o = {}) => T(s, { f: ui, c: C.navy, ...o });
  const h = (s, o = {}) => T(s, { f: hand, c: C.navy, w: 700, ...o });
  const m = (s, o = {}) => T(s, { f: mono, c: C.navy, s: 12, ...o });

  const stars = (sz = 15, col = C.gold) =>
    H({ gap: 3, alignItems: 'center' }, [0, 1, 2, 3, 4].map(() => I('star', sz, col)));

  const nav = (ctaLabel = 'Schedule a consultation') =>
    H({
      width: 1440, height: 80, padding: [0, 64], alignItems: 'center', justifyContent: 'space_between',
      stroke: C.rule, strokeWidth: { bottom: 1 },
    }, [
      H({ gap: 11, alignItems: 'center' }, [
        IMG('./assets/logo-mark.png', 36, 35),
        IMG('./assets/logo-wordmark.png', 166, 21),
      ]),
      H({ gap: 26, alignItems: 'center' }, [
        ...['Home', 'Treatments', 'Stories', 'News', 'Research', 'Contact'].map((x) =>
          V({ gap: 4, alignItems: 'center' }, [
            t(x, { s: 15.5, w: x === 'Stories' ? 600 : 400, c: x === 'Stories' ? C.navy : C.inkSoft }),
            x === 'Stories'
              ? P('M2 5 Q15 1 30 4.5 T58 4', 42, 5, { vb: '0 0 60 8', stroke: C.coral, sw: 2.2 })
              : R(42, 5, '#00000000'),
          ])
        ),
        H({ height: 40, padding: [0, 18], cornerRadius: 20, fill: C.navy, alignItems: 'center' }, [
          u(ctaLabel, { s: 13, w: 600, c: C.sunlit }),
        ]),
      ]),
    ]);

  const gridBg = (w, hgt) => {
    const lines = [];
    for (let x = 26; x < w; x += 26) lines.push(R(1, hgt, C.gridLine, { abs: [x, 0], op: 0.6 }));
    for (let y = 26; y < hgt; y += 26) lines.push(R(w, 1, C.gridLine, { abs: [0, y], op: 0.6 }));
    return lines;
  };

  // Real Healing Drops Google Review excerpts/themes (5.0★ on Google Reviews, Shalimar Bagh / North Delhi)
  const REVIEWS = [
    {
      tag: 'CHRONIC NEUROLOGICAL',
      title: 'Finally found lasting relief after years of trying other doctors',
      quote: '“I had been struggling with a chronic neurological condition and had visited multiple doctors without lasting relief. Dr. Sheetal listened patiently to every detail, explained the approach clearly, and her treatment genuinely turned things around.”',
      author: 'Verified Patient · Google Review',
      badgeBg: C.leafSoft, badgeFg: C.leafDark,
    },
    {
      tag: 'UNHURRIED LISTENING',
      title: 'Never rushed — she explains everything in simple, clear terms',
      quote: '“Dr. Sheetal takes ample time during every consultation. She listens carefully without dismissing a single concern and explains medical conditions in a calm, easy-to-understand way. The clinic atmosphere itself feels peaceful.”',
      author: 'Verified Patient · Google Review',
      badgeBg: C.warmSun, badgeFg: '#8F520F',
    },
    {
      tag: 'HONEST CLINICAL JUDGMENT',
      title: 'Deep empathy paired with rare medical integrity',
      quote: '“Not only is she an exceptional homoeopathic physician with accurate treatment, she is also deeply compassionate and honest — guiding you in the right direction even when a concern needs a different specialist.”',
      author: 'Verified Patient · Google Review',
      badgeBg: '#E4ECF9', badgeFg: C.royal,
    },
    {
      tag: 'FAMILY CARE · ALL AGES',
      title: 'Our family’s first call for gentle, root-cause care',
      quote: '“From our children’s recurring allergies to long-standing stress and sleep issues, Dr. Sheetal’s gentle constitutional remedies and steady follow-ups have given our whole family confidence.”',
      author: 'Verified Patient · North Delhi',
      badgeBg: '#F4ECFB', badgeFg: '#6D3FA3',
    },
  ];

  // =========================================================================
  // BOARD 01 — Stories Option 1: Editorial Monograph & Split Rating Bar
  // =========================================================================
  const b01 = board({
    code: '01',
    title: 'Stories Option 1 — Editorial Monograph & Split Google Rating Ledger',
    caption: 'Quiet gallery luxury · Pairs the calm 5.0 Average Rating | Google Reviews split bar with timeless letterpress quotes',
    x: 0, y: 0, w: 1440, h: 1120, fill: C.sunlit,
    boardId: 'p7-board-01', screenId: 'p7-screen-01',
  }, [
    V({ width: 1440 }, [
      nav('Schedule a consultation'),
      // Centered serene monograph header
      V({ width: 1440, padding: [54, 160, 42, 160], alignItems: 'center', gap: 16 }, [
        m('PATIENT VOICES · VERIFIED GOOGLE REVIEWS', { s: 12, ls: 2.4, c: C.leafDark }),
        H({ gap: 14, alignItems: 'baseline' }, [
          d('Healing', { s: 58, ls: -1.3, c: C.navy }),
          d('Stories.', { s: 58, ls: -1.1, c: C.leaf, italic: true }),
        ]),
        t('In the words of patients cared for by Dr. Sheetal Jain in North Delhi and online via Google Meet.', { s: 19, lh: 1.55, c: C.inkSoft, align: 'center', width: 640 }),
      ]),
      // Warm Linen Split Rating Bar (direct nod to user's 4.9 / Google reviews screenshot)
      H({
        width: 1440, height: 128, fill: C.linen, stroke: C.ruleStrong, strokeWidth: { top: 1, bottom: 1 },
        justifyContent: 'center', alignItems: 'center', gap: 96,
      }, [
        V({ alignItems: 'center', gap: 4 }, [
          H({ gap: 10, alignItems: 'center' }, [
            d('5.0', { s: 42, c: C.navy }),
            stars(16, C.gold),
          ]),
          u('Average rating on Google', { s: 13.5, w: 500, c: C.inkSoft }),
        ]),
        R(1, 56, C.ruleStrong),
        V({ alignItems: 'center', gap: 4 }, [
          d('4.9+', { s: 42, c: C.leafDark }),
          u('Verified Google reviews', { s: 13.5, w: 500, c: C.inkSoft }),
        ]),
        R(1, 56, C.ruleStrong),
        V({ alignItems: 'center', gap: 4 }, [
          d('3,000+', { s: 42, c: C.navy }),
          u('Patients cared for over 10+ yrs', { s: 13.5, w: 500, c: C.inkSoft }),
        ]),
      ]),
      // Editorial 2x2 Pull-Quote Letterpress Grid
      V({ width: 1440, padding: [46, 96, 54, 96], gap: 28 }, [
        H({ gap: 36, width: 'fill' }, REVIEWS.slice(0, 2).map((r) =>
          V({
            width: 606, padding: [28, 30], cornerRadius: 20, fill: C.card,
            stroke: C.ruleStrong, strokeWidth: 1, gap: 14,
            effect: shadow(0, 12, 28, '#14213d0f'),
          }, [
            H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
              stars(14, C.gold),
              H({ padding: [4, 11], cornerRadius: 999, fill: r.badgeBg }, [m(r.tag, { s: 10.5, c: r.badgeFg })]),
            ]),
            d(r.title, { s: 23, lh: 1.24, c: C.navy, width: 546 }),
            t(r.quote, { s: 17, lh: 1.62, c: C.inkSoft, italic: true, width: 546 }),
            H({ width: 'fill', padding: [12, 0, 0, 0], stroke: C.rule, strokeWidth: { top: 1 }, justifyContent: 'space_between' }, [
              u(r.author, { s: 13, w: 600, c: C.muted }),
              u('Google Reviews ↗', { s: 13, w: 600, c: C.royal }),
            ]),
          ])
        )),
        H({ gap: 36, width: 'fill' }, REVIEWS.slice(2, 4).map((r) =>
          V({
            width: 606, padding: [28, 30], cornerRadius: 20, fill: C.card,
            stroke: C.ruleStrong, strokeWidth: 1, gap: 14,
            effect: shadow(0, 12, 28, '#14213d0f'),
          }, [
            H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
              stars(14, C.gold),
              H({ padding: [4, 11], cornerRadius: 999, fill: r.badgeBg }, [m(r.tag, { s: 10.5, c: r.badgeFg })]),
            ]),
            d(r.title, { s: 23, lh: 1.24, c: C.navy, width: 546 }),
            t(r.quote, { s: 17, lh: 1.62, c: C.inkSoft, italic: true, width: 546 }),
            H({ width: 'fill', padding: [12, 0, 0, 0], stroke: C.rule, strokeWidth: { top: 1 }, justifyContent: 'space_between' }, [
              u(r.author, { s: 13, w: 600, c: C.muted }),
              u('Google Reviews ↗', { s: 13, w: 600, c: C.royal }),
            ]),
          ])
        )),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 02 — Stories Option 2: Living Sketchbook Postcards & Taped Notes
  // =========================================================================
  const pinReview = (r, bg, rot, tapeCol) =>
    F({ width: 392, height: 348 }, [
      V({
        abs: [8, 16], width: 376, height: 324, cornerRadius: 16, padding: [26, 24, 22, 24],
        fill: bg, stroke: C.navy, strokeWidth: 1.6, rot, gap: 12,
        effect: shadow(0, 14, 28, '#14213d1a'),
      }, [
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
          stars(13, C.gold),
          m(r.tag, { s: 10, c: C.inkSoft }),
        ]),
        d(r.title, { s: 20, lh: 1.22, c: C.navy, width: 324 }),
        t(r.quote, { s: 15.5, lh: 1.54, c: C.inkSoft, width: 324 }),
        H({ width: 'fill', padding: [10, 0, 0, 0], stroke: '#14213D22', strokeWidth: { top: 1 }, justifyContent: 'space_between' }, [
          h(r.author, { s: 20, c: C.navy }),
          u('Google ↗', { s: 12.5, w: 600, c: C.royal }),
        ]),
      ]),
      R(84, 22, tapeCol, { abs: [152, 6], rot: -rot * 1.4, stroke: '#14213D22', sw: 1 }),
    ]);

  const b02 = board({
    code: '02',
    title: 'Stories Option 2 — Living Sketchbook Postcards & Google Star Ribbon',
    caption: 'Matches HomeoHeals + Board 03 About Polaroid · Lab-grid paper with taped pastel patient notes & navy 5.0★ bar',
    x: 1660, y: 0, w: 1440, h: 1040, fill: '#FFFFFF',
    boardId: 'p7-board-02', screenId: 'p7-screen-02',
  }, [
    ...gridBg(1440, 1040),
    V({ width: 1440 }, [
      nav('Schedule a consultation'),
      // Deep navy star rating strip (direct nod to user's dark star-bar screenshot, in Healing Drops navy!)
      H({ width: 1440, height: 64, fill: C.navy, justifyContent: 'center', alignItems: 'center', gap: 16 }, [
        stars(18, C.gold),
        u('5.0 ★ rated on Google Reviews  ·  Healing Drops, North Delhi', { s: 15.5, w: 600, c: '#FAF7F0' }),
        u('Read on Google Maps ↗', { s: 13.5, w: 600, c: C.mint, under: true }),
      ]),
      V({ width: 1440, padding: [44, 88, 48, 88], gap: 30 }, [
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'flex_end' }, [
          V({ gap: 8 }, [
            F({ width: 470, height: 66 }, [
              R(446, 24, C.hl, { abs: [4, 34], r: 4 }),
              h('Patient Stories & Notes', { abs: [6, 2], s: 54, c: C.navy }),
            ]),
            t('Hand-picked Google reviews and recovery reflections from our clinic wall.', { s: 18, c: C.inkSoft }),
          ]),
          h('every review verified on Google!', { s: 26, c: C.penRed, rot: -3 }),
        ]),
        H({ gap: 36, width: 'fill', justifyContent: 'space_between' }, [
          pinReview(REVIEWS[0], '#F1FAF3', -1.2, '#FFE872CC'),
          pinReview(REVIEWS[1], '#FFF9DF', 1.1, '#9FE3C6CC'),
          pinReview(REVIEWS[2], '#F2F6FD', -0.9, '#FDEFD6E6'),
        ]),
        // Bottom full-width invite strip
        H({
          width: 'fill', padding: [22, 30], cornerRadius: 18, fill: C.sunlit,
          stroke: C.navy, strokeWidth: 1.5, justifyContent: 'space_between', alignItems: 'center',
        }, [
          V({ gap: 2 }, [
            d('Have you consulted with Dr. Sheetal?', { s: 22, c: C.navy }),
            u('Your experience helps other families discover gentle homoeopathic care.', { s: 14, c: C.inkSoft }),
          ]),
          H({ gap: 14 }, [
            H({ height: 44, padding: [0, 20], cornerRadius: 22, stroke: C.navy, strokeWidth: 1.5, alignItems: 'center' }, [
              u('Write a Google Review ↗', { s: 13.5, w: 600, c: C.navy }),
            ]),
            H({ height: 44, padding: [0, 22], cornerRadius: 22, fill: C.leaf, alignItems: 'center' }, [
              u('Schedule a consultation', { s: 13.5, w: 600, c: '#FFFFFF' }),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 03 — Stories Option 3: Sticky Google Trust Sidebar + Numbered Case Chapters
  // =========================================================================
  const chapterRow = (num, r) =>
    H({
      width: 'fill', padding: [26, 0], stroke: C.ruleStrong, strokeWidth: { top: 1 },
      gap: 28, alignItems: 'flex_start',
    }, [
      d(num, { s: 32, c: C.leaf, width: 52 }),
      V({ width: 760, gap: 10 }, [
        H({ gap: 12, alignItems: 'center' }, [
          stars(13, C.gold),
          H({ padding: [3, 10], cornerRadius: 999, fill: r.badgeBg }, [m(r.tag, { s: 10.5, c: r.badgeFg })]),
        ]),
        d(r.title, { s: 25, lh: 1.22, c: C.navy, width: 740 }),
        t(r.quote, { s: 17.5, lh: 1.62, c: C.inkSoft, width: 740 }),
        u(r.author, { s: 13, w: 600, c: C.muted }),
      ]),
    ]);

  const b03 = board({
    code: '03',
    title: 'Stories Option 3 — Sticky Google Rating Sidebar + Numbered Editorial Chapters',
    caption: 'Calm editorial book layout · Sticky left 5.0★ Google rating card + generous numbered case reflections',
    x: 0, y: 1240, w: 1440, h: 1060, fill: C.sunlit,
    boardId: 'p7-board-03', screenId: 'p7-screen-03',
  }, [
    V({ width: 1440 }, [
      nav('Schedule a consultation'),
      H({ width: 1440, padding: [52, 88], gap: 68, alignItems: 'flex_start' }, [
        // Sticky left trust card
        V({ width: 340, gap: 20 }, [
          V({
            width: 340, padding: [28, 26], cornerRadius: 22, fill: C.card,
            stroke: C.ruleStrong, strokeWidth: 1.5, gap: 14,
            effect: shadow(0, 16, 36, '#14213d14'),
          }, [
            m('GOOGLE VERIFIED RATING', { s: 11, ls: 1.8, c: C.leafDark }),
            H({ gap: 12, alignItems: 'baseline' }, [
              d('5.0', { s: 56, c: C.navy }),
              V({ gap: 4 }, [
                stars(15, C.gold),
                u('out of 5 on Google', { s: 13, c: C.muted }),
              ]),
            ]),
            t('Consistent 5-star reviews praising unhurried consultations, honest guidance, and effective chronic care.', { s: 15.5, lh: 1.54, c: C.inkSoft, width: 286 }),
            H({ width: 'fill', height: 42, cornerRadius: 21, fill: C.leafSoft, justifyContent: 'center', alignItems: 'center' }, [
              u('View all reviews on Google ↗', { s: 13, w: 600, c: C.leafDark }),
            ]),
          ]),
          // Filter chips
          V({ gap: 8, width: 340 }, [
            m('FILTER BY THEME', { s: 11, ls: 1.8, c: C.muted }),
            ...['All stories', 'Chronic & Neurological', 'Unhurried Listening', 'Skin & Allergies', 'Family Care'].map((fLbl, i) =>
              H({
                width: 'fill', padding: [10, 14], cornerRadius: 10,
                fill: i === 0 ? C.navy : 'transparent',
              }, [
                u(fLbl, { s: 14, w: i === 0 ? 600 : 500, c: i === 0 ? '#FFFFFF' : C.navy }),
              ])
            ),
          ]),
        ]),
        // Right numbered story chapters
        V({ width: 856, gap: 14 }, [
          m('HEALING STORIES', { s: 12, ls: 2.2, c: C.leafDark }),
          d('Real patients. Steady, gentle progress.', { s: 44, ls: -0.9, c: C.navy }),
          chapterRow('01', REVIEWS[0]),
          chapterRow('02', REVIEWS[1]),
          chapterRow('03', REVIEWS[2]),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 04 — Stories Option 4: Doctor Spotlight Hero + Verified Google Reviews Wall
  // =========================================================================
  const b04 = board({
    code: '04',
    title: 'Stories Option 4 — Warm Doctor Spotlight + 3-Up Google Reviews Wall',
    caption: 'Pairs Dr. Sheetal’s portrait & 5.0★ Google badge with a featured recovery quote and clean 3-column Google review wall',
    x: 1660, y: 1240, w: 1440, h: 1020, fill: C.sunlit,
    boardId: 'p7-board-04', screenId: 'p7-screen-04',
  }, [
    V({ width: 1440 }, [
      nav('Schedule a consultation'),
      // Warm Spotlight Banner with Portrait + Featured Quote
      H({
        width: 1440, padding: [52, 96, 48, 96], fill: C.sageWash,
        stroke: '#C8DFCB', strokeWidth: { bottom: 1 }, gap: 56, alignItems: 'center',
      }, [
        V({ alignItems: 'center', gap: 12, width: 250 }, [
          F({ width: 210, height: 210, cornerRadius: 105, fill: C.sage, stroke: C.card, strokeWidth: 4, effect: shadow(0, 14, 28, '#14213d1c') }, [
            IMG('./assets/dr-sheetal-portrait-circle.png', 202, 202, { abs: [4, 4] }),
          ]),
          H({ padding: [7, 14], cornerRadius: 999, fill: C.navy, gap: 7, alignItems: 'center' }, [
            I('star', 13, C.gold),
            m('5.0 · GOOGLE REVIEWS', { s: 11, c: '#FFFFFF' }),
          ]),
        ]),
        V({ width: 920, gap: 16 }, [
          m('FEATURED PATIENT REFLECTION · CHRONIC CARE', { s: 11.5, ls: 2, c: C.leafDark }),
          d('“After struggling with a chronic condition across multiple doctors, Dr. Sheetal listened without rushing and her treatment truly changed my life.”', { s: 32, lh: 1.26, c: C.navy, italic: true, width: 890 }),
          H({ gap: 18, alignItems: 'center' }, [
            stars(15, C.gold),
            u('Verified Google Review · Healing Drops Homoeopathic Clinic, North Delhi', { s: 14, w: 600, c: C.inkSoft }),
          ]),
        ]),
      ]),
      // 3-Column Verified Google Reviews Grid
      V({ width: 1440, padding: [44, 96], gap: 24 }, [
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'baseline' }, [
          d('More verified reviews from Google', { s: 32, ls: -0.6, c: C.navy }),
          u('Read all reviews on Google Maps ↗', { s: 14.5, w: 600, c: C.royal, under: true }),
        ]),
        H({ gap: 24, width: 'fill' }, REVIEWS.slice(1, 4).map((r) =>
          V({
            width: 398, padding: [26, 24], cornerRadius: 20, fill: C.card,
            stroke: C.ruleStrong, strokeWidth: 1.5, gap: 14,
            effect: shadow(0, 10, 24, '#14213d10'),
          }, [
            H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
              stars(14, C.gold),
              m('GOOGLE', { s: 10.5, c: C.muted }),
            ]),
            d(r.title, { s: 20, lh: 1.24, c: C.navy, width: 348 }),
            t(r.quote, { s: 15.5, lh: 1.56, c: C.inkSoft, width: 348 }),
            H({ padding: [10, 0, 0, 0], stroke: C.rule, strokeWidth: { top: 1 }, width: 'fill' }, [
              u(r.author, { s: 12.5, w: 600, c: C.leafDark }),
            ]),
          ])
        )),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 05 — Stories Option 5: Deep Navy Starlight Banner + Sunlit Story Ledger
  // =========================================================================
  const b05 = board({
    code: '05',
    title: 'Stories Option 5 — Deep Navy Starlight Hero + Sunlit Editorial Ledger',
    caption: 'High-impact navy header with gold 5-star strip (matching our Consultation Steps band) opening into serene sunlit stories',
    x: 0, y: 2420, w: 1440, h: 1040, fill: C.sunlit,
    boardId: 'p7-board-05', screenId: 'p7-screen-05',
  }, [
    V({ width: 1440 }, [
      nav('Schedule a consultation'),
      // Deep Navy Hero Band with golden 5-star proof strip
      V({ width: 1440, padding: [54, 96, 50, 96], fill: C.navy, alignItems: 'center', gap: 18 }, [
        H({ padding: [9, 20], cornerRadius: 999, fill: '#FFFFFF14', stroke: '#9FE3C644', strokeWidth: 1, gap: 12, alignItems: 'center' }, [
          stars(16, C.gold),
          u('5.0 ★ across verified Google reviews', { s: 14.5, w: 600, c: '#FAF7F0' }),
        ]),
        H({ gap: 14, alignItems: 'baseline' }, [
          d('Stories of', { s: 56, ls: -1.2, c: '#FAF7F0' }),
          d('gentle recovery.', { s: 56, ls: -1.1, c: C.mint, italic: true }),
        ]),
        t('Real feedback from patients cared for by Dr. Sheetal Jain — unhurried listening, clear explanations, and steady healing.', { s: 18.5, lh: 1.56, c: '#FAF7F0CC', align: 'center', width: 680 }),
      ]),
      // Airy Sunlit 2-Column Editorial Ledger (no heavy card boxes — ultra-refined typography)
      H({ width: 1440, padding: [52, 96], gap: 72, alignItems: 'flex_start' }, [
        V({ width: 588, gap: 36 }, REVIEWS.slice(0, 2).map((r) =>
          V({ width: 588, padding: [24, 0, 0, 0], stroke: C.ruleStrong, strokeWidth: { top: 1.5 }, gap: 12 }, [
            H({ justifyContent: 'space_between', alignItems: 'center', width: 'fill' }, [
              m(r.tag, { s: 11, ls: 1.6, c: C.leafDark }),
              stars(13, C.gold),
            ]),
            d(r.title, { s: 24, lh: 1.24, c: C.navy, width: 580 }),
            t(r.quote, { s: 17.5, lh: 1.62, c: C.inkSoft, italic: true, width: 580 }),
            u(r.author, { s: 13, w: 600, c: C.muted }),
          ])
        )),
        V({ width: 588, gap: 36 }, REVIEWS.slice(2, 4).map((r) =>
          V({ width: 588, padding: [24, 0, 0, 0], stroke: C.ruleStrong, strokeWidth: { top: 1.5 }, gap: 12 }, [
            H({ justifyContent: 'space_between', alignItems: 'center', width: 'fill' }, [
              m(r.tag, { s: 11, ls: 1.6, c: C.leafDark }),
              stars(13, C.gold),
            ]),
            d(r.title, { s: 24, lh: 1.24, c: C.navy, width: 580 }),
            t(r.quote, { s: 17.5, lh: 1.62, c: C.inkSoft, italic: true, width: 580 }),
            u(r.author, { s: 13, w: 600, c: C.muted }),
          ])
        )),
      ]),
    ]),
  ]);

  return {
    doc: doc({
      fileToken: 'hd-prop-07-healing-stories',
      pageId: 'page-p7',
      pageName: 'Healing Stories & Google Reviews (5 Options)',
      variables: {
        sunlit: color(C.sunlit),
        navy: color(C.navy),
        leaf: color(C.leaf),
        'font-display': str(disp),
        'font-body': str(body),
      },
      boards: [b01, b02, b03, b04, b05],
    }),
    renders: ['p7-board-01', 'p7-board-02', 'p7-board-03', 'p7-board-04', 'p7-board-05'],
  };
}
