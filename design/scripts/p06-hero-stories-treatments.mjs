// Proposal 06 (.pen only first):
//   Boards 01–05 — 5 World-Class Hero + Qualifications Strip Proposals (aligned with Healing Drops sunlit botanical theme)
//   Board 06     — New "Healing Stories" Page (.pen only, modeled on dynamichealinghomeopathy.com/healing-stories)
//   Boards 07–09 — 3 Treatments Page Layout Proposals (4-Up Big Grid, Editorial Row List, 2-Up + Category Sidebar)
import { makeKit } from './lib.mjs';

export function build() {
  const k = makeKit('h');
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
    ochre: '#E0B46C',
    hl: '#FFE872',
    penRed: '#D92A5E',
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
  const m = (s, o = {}) => T(s, { f: mono, c: C.navy, s: 12.5, ...o });

  const cta = (label = 'Schedule a consultation', bg = C.navy, fg = C.sunlit) =>
    H({ height: 48, padding: [0, 24], cornerRadius: 24, fill: bg, alignItems: 'center', gap: 9 }, [
      I('calendar', 15, fg),
      u(label, { s: 14, w: 600, c: fg }),
    ]);

  const nav = (active = 'Home', ctaLabel = 'Schedule a consultation') =>
    H({
      width: 1440, height: 82, padding: [0, 64], alignItems: 'center', justifyContent: 'space_between',
      stroke: C.rule, strokeWidth: { bottom: 1 },
    }, [
      H({ gap: 11, alignItems: 'center' }, [
        IMG('./assets/logo-mark.png', 38, 37),
        IMG('./assets/logo-wordmark.png', 172, 22),
      ]),
      H({ gap: 26, alignItems: 'center' }, [
        ...['Home', 'Treatments', 'Stories', 'News', 'Research', 'Contact'].map((x) =>
          V({ gap: 4, alignItems: 'center' }, [
            t(x, { s: 15.5, w: x === active ? 600 : 400, c: x === active ? C.navy : C.inkSoft }),
            x === active
              ? P('M2 5 Q15 1 30 4.5 T58 4', 40, 5, { vb: '0 0 60 8', stroke: C.coral, sw: 2.2 })
              : R(40, 5, '#00000000'),
          ])
        ),
        H({ height: 40, padding: [0, 18], cornerRadius: 20, fill: C.navy, alignItems: 'center' }, [
          u(ctaLabel, { s: 13, w: 600, c: C.sunlit }),
        ]),
      ]),
    ]);

  const trustBar = (bg = C.linen, valColor = C.navy, borderTop = C.ruleStrong) =>
    H({
      width: 1440, height: 112, fill: bg, stroke: borderTop, strokeWidth: { top: 1 },
      padding: [0, 96], alignItems: 'center', justifyContent: 'space_between',
    }, [
      ...[
        ['10+ years', 'Clinical experience'],
        ['3,000+', 'Patients cared for'],
        ['NHMC, Delhi', 'BHMS · Nehru Homoeopathic College'],
        ['NHMC, Lucknow', 'MD (Homoeopathy)'],
      ].map(([v, l], idx) =>
        H({ alignItems: 'center', gap: 0, width: 310, justifyContent: 'center' }, [
          idx > 0 ? R(1, 44, C.ruleStrong, { abs: [0, 0] }) : null,
          V({ gap: 4, alignItems: 'center', width: 290 }, [
            d(v, { s: 25, c: valColor, align: 'center' }),
            u(l, { s: 12.5, w: 500, c: C.inkSoft, align: 'center' }),
          ]),
        ])
      ),
    ]);

  const botanicRings = (x, y, size = 340, colorHex = C.leaf) =>
    F({ abs: [x, y], width: size, height: size, op: 0.14 }, [
      E(size, size, null, { abs: [0, 0], stroke: colorHex, sw: 1.5 }),
      E(size * 0.78, size * 0.78, null, { abs: [size * 0.11, size * 0.11], stroke: colorHex, sw: 1.2 }),
      E(size * 0.56, size * 0.56, null, { abs: [size * 0.22, size * 0.22], stroke: C.ochre, sw: 1.2 }),
      E(size * 0.34, size * 0.34, C.leafSoft, { abs: [size * 0.33, size * 0.33], stroke: colorHex, sw: 1 }),
    ]);

  // Exact CURRENT Hero (unchanged) — used above all 5 Qualifications Bar options
  const currentHero = () =>
    F({ width: 1440, height: 620, clip: true, fill: C.sunlit }, [
      // Exact sunlit diagonal beams from live index.html
      R(210, 900, '#FDEFD6D9', { abs: [810, -120], rot: 18 }),
      R(380, 900, '#FDEFD6A6', { abs: [1080, -120], rot: 18 }),
      V({ width: 1440, height: 620 }, [
        nav('Home', 'Consult Now'),
        H({ width: 1440, padding: [36, 96, 20, 96], justifyContent: 'space_between', alignItems: 'center' }, [
          V({ width: 650, gap: 18 }, [
            t('Dr. Sheetal Jain — BHMS (NHMC, Delhi), MD (NHMC, Lucknow)', { s: 16, c: C.inkSoft }),
            V({ gap: 0 }, [
              d('Gentle care for your', { s: 64, lh: 1.04, ls: -1.5, c: C.navy }),
              d("family's health.", { s: 64, lh: 1.04, ls: -1.5, c: C.navy }),
            ]),
            t('Personalised, holistic homoeopathic treatment for acute and chronic concerns, in person in North Delhi and through unhurried online video consultations.', { s: 19, lh: 1.6, c: C.inkSoft, width: 540 }),
            H({ gap: 22, alignItems: 'center', padding: [10, 0, 0, 0] }, [
              H({ height: 46, padding: [0, 22], cornerRadius: 23, fill: C.navy, alignItems: 'center', gap: 9 }, [
                I('message-circle', 15, C.sunlit),
                u('Consult Now', { s: 14, w: 600, c: C.sunlit }),
              ]),
              u('See consultation options', { s: 14.5, w: 600, c: C.royal, under: true }),
              u('Browse 37 conditions', { s: 14.5, w: 600, c: C.royal, under: true }),
            ]),
          ]),
          // Exact current Taped Bottle Polaroid
          F({ width: 370, height: 460 }, [
            F({
              abs: [20, 20], width: 326, height: 394, cornerRadius: 4, fill: '#FFFFFF',
              stroke: '#14213D1A', strokeWidth: 1, rot: 2.1, effect: shadow(0, 22, 42, '#14213d26'),
            }, [
              F({ abs: [18, 18], width: 290, height: 268, cornerRadius: 2, fill: C.leafSoft }, [
                IMG('./assets/logo-mark.png', 180, 176, { abs: [55, 46] }),
              ]),
              h('open 10–1 and 5–8', { abs: [18, 304], width: 290, s: 28, c: C.navy, align: 'center' }),
              m('North Delhi & online video', { abs: [18, 340], width: 290, s: 12, c: C.muted, align: 'center' }),
            ]),
            R(92, 24, '#FFE872B8', { abs: [138, 8], rot: -1.5, stroke: '#14213D1F', sw: 1 }),
            h('closed Sundays!', { abs: [216, 418], s: 24, c: C.penRed, rot: -4 }),
          ]),
        ]),
      ]),
    ]);

  // =========================================================================
  // BOARD 01 — Qualifications Bar Option 1: Warm Botanical Linen Ledger
  // =========================================================================
  const b01 = board({
    code: '01',
    title: 'Trust Bar Option 1 — Warm Botanical Linen Ledger (Current Hero Untouched)',
    caption: 'Warm sunlit linen strip directly beneath the current Hero · Emerald numbers + navy college degrees',
    x: 0, y: 0, w: 1440, h: 742, fill: C.sunlit,
    boardId: 'p6-board-01', screenId: 'p6-screen-01',
  }, [
    V({ width: 1440 }, [
      currentHero(),
      H({
        width: 1440, height: 122, fill: '#F5EBD8', stroke: C.ruleStrong, strokeWidth: { top: 1 },
        padding: [0, 96], alignItems: 'center', justifyContent: 'space_between',
      }, [
        ...[
          ['10+ years', 'Clinical experience', C.leafDark],
          ['3,000+', 'Patients cared for', C.leafDark],
          ['NHMC, Delhi', 'BHMS · Nehru Homoeopathic College', C.navy],
          ['NHMC, Lucknow', 'MD (Homoeopathy)', C.navy],
        ].map(([v, l, col], idx) =>
          H({ alignItems: 'center', width: 310, justifyContent: 'center' }, [
            idx > 0 ? R(1, 46, C.ruleStrong, { abs: [0, 0] }) : null,
            V({ gap: 5, alignItems: 'center', width: 290 }, [
              d(v, { s: 27, c: col, align: 'center' }),
              u(l, { s: 12.5, w: 500, c: C.inkSoft, align: 'center' }),
            ]),
          ])
        ),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 02 — Qualifications Bar Option 2: Floating Ivory Credential Card with Icons
  // =========================================================================
  const b02 = board({
    code: '02',
    title: 'Trust Bar Option 2 — Floating Ivory Credential Card + Botanical Icons',
    caption: 'Elevated rounded card floating cleanly at the bottom of our sunlit Hero with delicate icon medallions',
    x: 1660, y: 0, w: 1440, h: 760, fill: C.sunlit,
    boardId: 'p6-board-02', screenId: 'p6-screen-02',
  }, [
    V({ width: 1440, fill: C.sunlit }, [
      currentHero(),
      H({ width: 1440, padding: [0, 96, 28, 96], fill: C.sunlit }, [
        H({
          width: 'fill', height: 112, cornerRadius: 22, fill: C.card,
          stroke: C.ruleStrong, strokeWidth: 1.5, effect: shadow(0, 16, 36, '#14213d16'),
          padding: [0, 32], alignItems: 'center', justifyContent: 'space_between',
        }, [
          ...[
            ['clock', '10+ years', 'Clinical experience'],
            ['heart-handshake', '3,000+', 'Patients cared for'],
            ['graduation-cap', 'NHMC, Delhi', 'BHMS · Nehru College'],
            ['award', 'NHMC, Lucknow', 'MD (Homoeopathy)'],
          ].map(([ic, v, l], idx) =>
            H({ alignItems: 'center', gap: 14, width: 280 }, [
              idx > 0 ? R(1, 46, C.rule, { abs: [-14, 0] }) : null,
              F({ width: 44, height: 44, cornerRadius: 22, fill: C.leafSoft }, [
                I(ic, 20, C.leafDark, { abs: [12, 12] }),
              ]),
              V({ gap: 2 }, [
                d(v, { s: 22, c: C.navy }),
                u(l, { s: 12, w: 500, c: C.muted }),
              ]),
            ])
          ),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 03 — Qualifications Bar Option 3: Taped Sage Sketchbook Strip
  // =========================================================================
  const b03 = board({
    code: '03',
    title: 'Trust Bar Option 3 — Soft Sage Sketchbook Ribbon',
    caption: 'Muted botanical sage wash (#E8F3E9) with hand-written Caveat numerals bridging straight into HomeoHeals',
    x: 0, y: 880, w: 1440, h: 742, fill: C.sunlit,
    boardId: 'p6-board-03', screenId: 'p6-screen-03',
  }, [
    V({ width: 1440 }, [
      currentHero(),
      H({
        width: 1440, height: 122, fill: '#E8F3E9', stroke: '#C0DBC4', strokeWidth: { top: 1.5 },
        padding: [0, 96], alignItems: 'center', justifyContent: 'space_between',
      }, [
        ...[
          ['10+ years', 'Clinical practice', true],
          ['3,000+ patients', 'Cared for gently', true],
          ['NHMC, Delhi', 'BHMS · Nehru Homoeopathic College', false],
          ['NHMC, Lucknow', 'MD (Homoeopathy)', false],
        ].map(([v, l, isHand], idx) =>
          H({ alignItems: 'center', width: 310, justifyContent: 'center' }, [
            idx > 0 ? R(1, 44, '#B5D2BA', { abs: [0, 0] }) : null,
            V({ gap: 3, alignItems: 'center', width: 290 }, [
              isHand ? h(v, { s: 34, c: C.leafDark, align: 'center' }) : d(v, { s: 25, c: C.navy, align: 'center' }),
              m(l.toUpperCase(), { s: 10.5, ls: 0.8, c: C.inkSoft, align: 'center' }),
            ]),
          ])
        ),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 04 — Qualifications Bar Option 4: Deep Navy Clinical Seal Bar
  // =========================================================================
  const b04 = board({
    code: '04',
    title: 'Trust Bar Option 4 — Deep Navy Clinical Seal Ribbon',
    caption: 'Crisp navy-and-mint authority bar mirroring our Consultation Steps band · High-contrast credibility',
    x: 1660, y: 880, w: 1440, h: 742, fill: C.sunlit,
    boardId: 'p6-board-04', screenId: 'p6-screen-04',
  }, [
    V({ width: 1440 }, [
      currentHero(),
      H({
        width: 1440, height: 122, fill: C.navy,
        padding: [0, 96], alignItems: 'center', justifyContent: 'space_between',
      }, [
        ...[
          ['10+ years', 'Clinical experience', C.mint],
          ['3,000+', 'Patients cared for', C.mint],
          ['NHMC, Delhi', 'BHMS · Nehru Homoeopathic College', '#FAF7F0'],
          ['NHMC, Lucknow', 'MD (Homoeopathy)', '#FAF7F0'],
        ].map(([v, l, col], idx) =>
          H({ alignItems: 'center', width: 310, justifyContent: 'center' }, [
            idx > 0 ? R(1, 44, '#FFFFFF26', { abs: [0, 0] }) : null,
            V({ gap: 5, alignItems: 'center', width: 290 }, [
              d(v, { s: 26, c: col, align: 'center' }),
              u(l, { s: 12.5, w: 500, c: '#FAF7F0B8', align: 'center' }),
            ]),
          ])
        ),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 05 — Qualifications Bar Option 5: Pure Sunlit Editorial Hairlines + Botanical Dots
  // =========================================================================
  const b05 = board({
    code: '05',
    title: 'Trust Bar Option 5 — Quiet Sunlit Editorial Hairlines',
    caption: 'Zero color jump · Same sunlit cream paper framed by twin fine hairlines & emerald accent dots',
    x: 0, y: 1760, w: 1440, h: 742, fill: C.sunlit,
    boardId: 'p6-board-05', screenId: 'p6-screen-05',
  }, [
    V({ width: 1440, fill: C.sunlit }, [
      currentHero(),
      H({ width: 1440, padding: [0, 96, 20, 96], fill: C.sunlit }, [
        H({
          width: 'fill', height: 102, stroke: C.ruleStrong, strokeWidth: { top: 1.5, bottom: 1.5 },
          alignItems: 'center', justifyContent: 'space_between', padding: [0, 12],
        }, [
          ...[
            ['10+ years', 'Clinical experience'],
            ['3,000+', 'Patients cared for'],
            ['NHMC, Delhi', 'BHMS · Nehru Homoeopathic College'],
            ['NHMC, Lucknow', 'MD (Homoeopathy)'],
          ].map(([v, l], idx) =>
            H({ alignItems: 'center', gap: 28 }, [
              idx > 0 ? E(7, 7, C.leaf, { op: 0.6 }) : null,
              V({ gap: 4, alignItems: 'center', width: 260 }, [
                d(v, { s: 26, c: C.navy, align: 'center' }),
                u(l, { s: 12.5, w: 500, c: C.muted, align: 'center' }),
              ]),
            ])
          ),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 06 — New "Healing Stories" Page (.pen only, modeled on dynamichealinghomeopathy.com/healing-stories)
  // =========================================================================
  const storyCard = (cat, catBg, catFg, meta, title, quote, shift) =>
    V({
      width: 620, padding: [26, 28, 24, 28], cornerRadius: 20, fill: C.card,
      stroke: C.ruleStrong, strokeWidth: 1.5, gap: 14,
      effect: shadow(0, 12, 28, '#14213d12'),
    }, [
      H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
        H({ padding: [5, 11], cornerRadius: 999, fill: catBg }, [
          m(cat, { s: 11, c: catFg }),
        ]),
        m(meta, { s: 11.5, c: C.muted }),
      ]),
      d(title, { s: 24, lh: 1.22, c: C.navy, width: 564 }),
      t(quote, { s: 17, lh: 1.58, c: C.inkSoft, italic: true, width: 564 }),
      H({ width: 'fill', padding: [12, 0, 0, 0], stroke: C.rule, strokeWidth: { top: 1 }, justifyContent: 'space_between', alignItems: 'center' }, [
        u(shift, { s: 13, w: 500, c: C.leafDark }),
        u('Read story →', { s: 13.5, w: 600, c: C.royal }),
      ]),
    ]);

  const b06 = board({
    code: '06',
    title: 'New Page — Healing Stories (.pen only first)',
    caption: 'Modeled on dynamichealinghomeopathy.com/healing-stories in Healing Drops sunlit botanical theme',
    x: 1660, y: 1880, w: 1440, h: 1220, fill: C.sunlit,
    boardId: 'p6-board-06', screenId: 'p6-screen-06',
  }, [
    V({ width: 1440, gap: 0 }, [
      nav('Stories', 'Schedule a consultation'),
      V({ width: 1440, padding: [46, 88, 52, 88], gap: 30 }, [
        // Editorial header
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'flex_end' }, [
          V({ gap: 10, width: 760 }, [
            m('PATIENT JOURNEYS · ANONYMISED CASE REFLECTIONS', { s: 12, ls: 2.2, c: C.leafDark }),
            H({ gap: 12, alignItems: 'baseline' }, [
              d('Healing', { s: 54, ls: -1.1, c: C.navy }),
              d('Stories.', { s: 54, ls: -1.1, c: C.leaf, italic: true }),
            ]),
            t('Real stories of steady, constitutional recovery from patients cared for in North Delhi and online via Google Meet. Names changed for privacy.', { s: 18.5, lh: 1.58, c: C.inkSoft, width: 720 }),
          ]),
          cta('Schedule a consultation', C.navy, C.sunlit),
        ]),

        // Filter pills
        H({ gap: 10 }, [
          ...['All stories', 'Thyroid & Hormones', 'Skin & Eczema', 'Respiratory', 'Chronic & Joint', 'Mind & Sleep'].map((lbl, i) =>
            H({
              padding: [8, 16], cornerRadius: 999,
              fill: i === 0 ? C.navy : C.card,
              stroke: i === 0 ? C.navy : C.ruleStrong, strokeWidth: 1.5,
            }, [
              u(lbl, { s: 13, w: 600, c: i === 0 ? '#FFFFFF' : C.navy }),
            ])
          ),
        ]),

        // Featured story banner
        H({
          width: 'fill', padding: [30, 34], cornerRadius: 22, fill: C.sageWash,
          stroke: '#B9D6BE', strokeWidth: 1.5, gap: 36, alignItems: 'center',
        }, [
          V({ width: 820, gap: 12 }, [
            m('FEATURED JOURNEY · ECZEMA & STEROID TAPER · 9 MONTHS', { s: 11.5, ls: 1.8, c: C.leafDark }),
            d('“For the first time in six years, I slept through winter without flaring or reaching for steroid creams.”', { s: 28, lh: 1.28, c: C.navy, width: 800, italic: true }),
            u('— R.K., 31 · Online consultation (Google Meet) · Constitutional skin care', { s: 14, w: 600, c: C.inkSoft }),
          ]),
          V({ width: 280, padding: [18, 20], cornerRadius: 16, fill: C.card, stroke: C.ruleStrong, strokeWidth: 1, gap: 8 }, [
            m('CLINICAL NOTE', { s: 11, c: C.leaf }),
            t('Detailed 90-min intake uncovered sleep & stress triggers alongside recurrent seasonal flares.', { s: 14.5, lh: 1.48, c: C.inkSoft, width: 240 }),
            u('Read full case reflection →', { s: 13.5, w: 600, c: C.royal, under: true }),
          ]),
        ]),

        // 2x2 Story Grid
        H({ gap: 24, width: 'fill' }, [
          storyCard(
            'THYROID & HORMONES', C.leafSoft, C.leafDark, 'Female, 34 · 8 months',
            'Steady energy & regular cycles after years of fatigue',
            '“Dr. Sheetal spent over an hour listening to things no doctor had asked before — my sleep, headaches, and stress patterns. Within months, my energy returned steadily.”',
            'Outcome: Improved energy & regularised cycle'
          ),
          storyCard(
            'RESPIRATORY · CHILD CARE', '#E4ECF9', C.royal, 'Child, 7 · North Delhi clinic',
            'Fewer winter nebulisers and calmer seasonal breathing',
            '“Every October meant antibiotics and sleepless wheezing nights. After gentle constitutional remedies over two seasons, this winter passed without a single emergency visit.”',
            'Outcome: Reduced flare frequency & better immunity'
          ),
        ]),
        H({ gap: 24, width: 'fill' }, [
          storyCard(
            'MIND & SLEEP', '#F3ECFB', '#6D3FA3', 'Male, 41 · Google Meet',
            'Deep, unbroken sleep and relief from weekly migraines',
            '“I thought migraines were just part of work stress. Looking beneath the triggers changed both my headaches and how calm I feel at the end of the day.”',
            'Outcome: Migraine-free months & restorative sleep'
          ),
          storyCard(
            'DIGESTIVE & IBD', C.warmSun, '#9A5B13', 'Female, 29 · Online consult',
            'Calm digestion without living around food fear',
            '“After years of bloating and unpredictable gut flares, having a realistic, gentle plan gave me back the confidence to travel and eat normally again.”',
            'Outcome: Steady gut comfort & lower flare intensity'
          ),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 07 — Treatments Layout Idea A: 4-Up Generous Illustrated Grid
  // =========================================================================
  const bigCard = (img, name, sub) =>
    V({
      width: 298, padding: [26, 20, 22, 20], cornerRadius: 20, fill: C.card,
      stroke: C.ruleStrong, strokeWidth: 1.5, alignItems: 'center', gap: 12,
      effect: shadow(0, 10, 24, '#14213d12'),
    }, [
      F({ width: 108, height: 108, cornerRadius: 22, fill: C.sunlit, stroke: C.rule, strokeWidth: 1 }, [
        IMG(img, 84, 84, { abs: [12, 12] }),
      ]),
      d(name, { s: 20, c: C.navy, align: 'center' }),
      u(sub, { s: 13, c: C.inkSoft, align: 'center', width: 246 }),
    ]);

  const b07 = board({
    code: '07',
    title: 'Treatments Layout A — 4-Up Generous Illustrated Grid',
    caption: '4 larger cards per row · Bigger 84px diagrams · Category chips + click-to-flip 3D popup',
    x: 0, y: 2820, w: 1440, h: 780, fill: C.sunlit,
    boardId: 'p6-board-07', screenId: 'p6-screen-07',
  }, [
    V({ width: 1440, padding: [40, 88], gap: 24 }, [
      H({ width: 'fill', justifyContent: 'space_between', alignItems: 'flex_end' }, [
        V({ gap: 6 }, [
          d('Conditions', { s: 42, ls: -0.8, c: C.navy }),
          t('Tap any card to flip open symptoms, causes, and homoeopathic care.', { s: 17.5, c: C.inkSoft }),
        ]),
        H({ gap: 10 }, [
          H({ width: 280, height: 42, padding: [0, 16], cornerRadius: 21, fill: C.card, stroke: C.ruleStrong, strokeWidth: 1.5, alignItems: 'center', gap: 8 }, [
            I('search', 15, C.muted),
            u('Search 37 conditions…', { s: 13.5, c: C.muted }),
          ]),
          cta('Consult Now', C.navy, C.sunlit),
        ]),
      ]),
      H({ gap: 24 }, [
        bigCard('../assets/treatments/thyroid-300x300.png', 'Thyroidism', 'Hypo & hyperthyroidism balance'),
        bigCard('../assets/treatments/dermatitis-300x300.png', 'Eczema / Dermatitis', 'Gentle, non-suppressive skin relief'),
        bigCard('../assets/treatments/asthma-300x300.png', 'Asthma', 'Airway sensitivity & immunity'),
        bigCard('../assets/treatments/ovarian-cancer-300x300.png', 'PCOS', 'Hormonal rhythm & cycle care'),
      ]),
      H({ gap: 24 }, [
        bigCard('../assets/treatments/fear-300x300.png', 'Anxiety', 'Calm nervous system & sleep'),
        bigCard('../assets/treatments/symptoms-300x300.png', 'Rheumatoid Arthritis', 'Joint stiffness & inflammation'),
        bigCard('../assets/treatments/intestine-1-300x300.png', "Crohn's Disease", 'Long-term gut inflammation care'),
        bigCard('../assets/treatments/headache-300x300.png', 'Headache & Migraine', 'Trigger mapping & gentle relief'),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 08 — Treatments Layout B: Editorial Illustrated Row List (1 Image + Description per Row)
  // =========================================================================
  const rowItem = (img, cat, name, desc, tags) =>
    H({
      width: 'fill', padding: [20, 24], cornerRadius: 20, fill: C.card,
      stroke: C.ruleStrong, strokeWidth: 1.5, gap: 24, alignItems: 'center',
      effect: shadow(0, 8, 22, '#14213d0f'),
    }, [
      F({ width: 100, height: 100, cornerRadius: 18, fill: C.sunlit, stroke: C.rule, strokeWidth: 1 }, [
        IMG(img, 76, 76, { abs: [12, 12] }),
      ]),
      V({ width: 820, gap: 6 }, [
        H({ gap: 10, alignItems: 'center' }, [
          d(name, { s: 24, c: C.navy }),
          H({ padding: [3, 10], cornerRadius: 999, fill: C.leafSoft }, [m(cat, { s: 10.5, c: C.leafDark })]),
        ]),
        t(desc, { s: 16.5, lh: 1.5, c: C.inkSoft, width: 800 }),
        H({ gap: 8, padding: [2, 0, 0, 0] }, tags.map((tg) =>
          H({ padding: [3, 10], cornerRadius: 999, fill: C.sunlit, stroke: C.rule, strokeWidth: 1 }, [
            u(tg, { s: 11.5, c: C.muted }),
          ])
        )),
      ]),
      H({ padding: [10, 18], cornerRadius: 999, stroke: C.navy, strokeWidth: 1.5, alignItems: 'center', gap: 6 }, [
        u('Read details →', { s: 13.5, w: 600, c: C.navy }),
      ]),
    ]);

  const b08 = board({
    code: '08',
    title: 'Treatments Layout B — Editorial Row List (1 Image + Description per Row)',
    caption: 'Directly explores your idea: one illustrated diagram + plain-English description per row; click opens full details popup',
    x: 1660, y: 3220, w: 1440, h: 780, fill: C.sunlit,
    boardId: 'p6-board-08', screenId: 'p6-screen-08',
  }, [
    V({ width: 1440, padding: [40, 88], gap: 18 }, [
      H({ width: 'fill', justifyContent: 'space_between', alignItems: 'flex_end', padding: [0, 0, 6, 0] }, [
        V({ gap: 4 }, [
          d('Conditions', { s: 40, ls: -0.8, c: C.navy }),
          t('Scan symptoms at a glance — click any row to open the full care guide.', { s: 17, c: C.inkSoft }),
        ]),
        m('37 ILLUSTRATED GUIDES · CLICK ANY ROW', { s: 12, c: C.leafDark }),
      ]),
      rowItem(
        '../assets/treatments/thyroid-300x300.png', 'CHRONIC · HORMONAL', 'Thyroidism',
        'Constitutional support for hypo- and hyperthyroidism — addressing fatigue, weight shifts, temperature sensitivity, and hormonal rhythm gently.',
        ['Fatigue', 'Weight shifts', 'Hair fall', 'Mood changes']
      ),
      rowItem(
        '../assets/treatments/dermatitis-300x300.png', 'SKIN & HAIR', 'Eczema / Dermatitis',
        'Root-cause skin care for dry, itchy, recurrent patches without steroid suppression — calming flares while strengthening skin barrier resilience.',
        ['Itching & dryness', 'Seasonal flares', 'Sensitive skin']
      ),
      rowItem(
        '../assets/treatments/asthma-300x300.png', 'RESPIRATORY', 'Asthma',
        'Individualised support for recurrent wheezing, allergic coughs, and seasonal breathlessness in both children and adults.',
        ['Wheezing', 'Allergic triggers', 'Night cough']
      ),
      rowItem(
        '../assets/treatments/ovarian-cancer-300x300.png', "WOMEN'S HEALTH", 'PCOS',
        'Holistic hormonal balance for irregular cycles, acne, weight resistance, and metabolic health tailored to each woman’s constitution.',
        ['Irregular cycles', 'Hormonal acne', 'Metabolic balance']
      ),
    ]),
  ]);

  // =========================================================================
  // BOARD 09 — Treatments Layout C: 2-Up Rich Cards + Sticky Category Sidebar
  // =========================================================================
  const rich2Card = (img, name, desc) =>
    H({
      width: 472, padding: [20, 20], cornerRadius: 18, fill: C.card,
      stroke: C.ruleStrong, strokeWidth: 1.5, gap: 18, alignItems: 'center',
      effect: shadow(0, 8, 22, '#14213d10'),
    }, [
      F({ width: 88, height: 88, cornerRadius: 16, fill: C.sunlit, stroke: C.rule, strokeWidth: 1 }, [
        IMG(img, 68, 68, { abs: [10, 10] }),
      ]),
      V({ width: 320, gap: 6 }, [
        d(name, { s: 21, c: C.navy }),
        t(desc, { s: 15, lh: 1.46, c: C.inkSoft, width: 315 }),
        u('Open care guide →', { s: 13, w: 600, c: C.leafDark }),
      ]),
    ]);

  const b09 = board({
    code: '09',
    title: 'Treatments Layout C — 2-Up Rich Preview Cards + Category Sidebar',
    caption: 'Balances visual density and scannability: sticky left category index + 2 spacious illustrated preview cards per row',
    x: 0, y: 3720, w: 1440, h: 720, fill: C.sunlit,
    boardId: 'p6-board-09', screenId: 'p6-screen-09',
  }, [
    H({ abs: [88, 52], width: 1264, gap: 44, alignItems: 'flex_start' }, [
      // Left sticky category sidebar
      V({ width: 252, gap: 10 }, [
        m('CATEGORIES (37)', { s: 11.5, ls: 2, c: C.leafDark }),
        ...[
          ['All Conditions', '37', true],
          ['Chronic & Systemic', '10', false],
          ['Skin & Hair', '4', false],
          ['Mind & Lifestyle', '6', false],
          ['Respiratory', '3', false],
          ["Women's & Urinary", '5', false],
          ['Digestive & Liver', '9', false],
        ].map(([label, cnt, on]) =>
          H({
            width: 'fill', padding: [11, 14], cornerRadius: 12,
            fill: on ? C.navy : 'transparent',
            justifyContent: 'space_between', alignItems: 'center',
          }, [
            u(label, { s: 14, w: on ? 600 : 500, c: on ? '#FFFFFF' : C.navy }),
            m(cnt, { s: 12, c: on ? C.mint : C.muted }),
          ])
        ),
      ]),
      // Right 2-column rich cards
      V({ width: 968, gap: 18 }, [
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
          d('All 37 conditions', { s: 32, ls: -0.6, c: C.navy }),
          H({ width: 280, height: 40, padding: [0, 14], cornerRadius: 20, fill: C.card, stroke: C.ruleStrong, strokeWidth: 1.5, alignItems: 'center', gap: 8 }, [
            I('search', 14, C.muted),
            u('Filter by symptom or name…', { s: 13, c: C.muted }),
          ]),
        ]),
        H({ gap: 20 }, [
          rich2Card('../assets/treatments/thyroid-300x300.png', 'Thyroidism', 'Hypo & hyperthyroidism — fatigue, metabolism, and gentle endocrine support.'),
          rich2Card('../assets/treatments/dermatitis-300x300.png', 'Eczema / Dermatitis', 'Dry, itchy, recurrent skin patches addressed at the root without steroids.'),
        ]),
        H({ gap: 20 }, [
          rich2Card('../assets/treatments/asthma-300x300.png', 'Asthma', 'Allergic wheezing, tight chest, and seasonal immunity for kids & adults.'),
          rich2Card('../assets/treatments/ovarian-cancer-300x300.png', 'PCOS', 'Irregular cycles, hormonal balance, and metabolic constitution care.'),
        ]),
        H({ gap: 20 }, [
          rich2Card('../assets/treatments/fear-300x300.png', 'Anxiety', 'Restlessness, palpitations, and stress-linked sleep disturbance.'),
          rich2Card('../assets/treatments/symptoms-300x300.png', 'Rheumatoid Arthritis', 'Morning joint stiffness, swelling, and long-term mobility support.'),
        ]),
      ]),
    ]),
  ]);

  return {
    doc: doc({
      fileToken: 'hd-prop-06-hero-stories-treatments',
      pageId: 'page-p6',
      pageName: 'Hero, Healing Stories & Treatments Proposals',
      variables: {
        sunlit: color(C.sunlit),
        navy: color(C.navy),
        leaf: color(C.leaf),
        'font-display': str(disp),
        'font-body': str(body),
      },
      boards: [b01, b02, b03, b04, b05, b06, b07, b08, b09],
    }),
    renders: ['p6-board-01', 'p6-board-02', 'p6-board-03', 'p6-board-04', 'p6-board-05', 'p6-board-06', 'p6-board-07', 'p6-board-08', 'p6-board-09'],
  };
}
