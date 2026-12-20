// Proposal 08 (.pen only):
//   5 Upgraded World-Class "Living Sketchbook" Design Variations for Patient Stories & Notes
//   Building directly on Board 02's beloved vibe (grid paper, washi tape, handwritten Caveat,
//   pastel postcards, red margin notes, and navy 5.0★ Google ribbon) — elevated to gallery craft.
import { makeKit } from './lib.mjs';

export function build() {
  const k = makeKit('v');
  const { F, V, H, T, I, R, E, P, IMG, shadow, board, color, str, doc } = k;

  const C = {
    sunlit: '#FFF9EE',
    warmSun: '#FDEFD6',
    linen: '#F5EBD8',
    sage: '#E6F3EA',
    sageWash: '#ECF5EE',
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
    ochre: '#E0B46C',
    sky: '#93B4E8',
    lilac: '#C3A8E8',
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
  const m = (s, o = {}) => T(s, { f: mono, c: C.navy, s: 11.5, ...o });

  // Crisp filled golden star SVG path (solid, never hollow!)
  const solidStar = (sz = 14, col = C.gold) =>
    P('M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z', sz, sz, {
      vb: '0 0 24 24', fill: col,
    });
  const solidStars = (sz = 14, col = C.gold) =>
    H({ gap: 3, alignItems: 'center' }, [0, 1, 2, 3, 4].map(() => solidStar(sz, col)));

  const gridBg = (w, hgt) => {
    const lines = [];
    for (let x = 26; x < w; x += 26) lines.push(R(1, hgt, C.gridLine, { abs: [x, 0], op: 0.62 }));
    for (let y = 26; y < hgt; y += 26) lines.push(R(w, 1, C.gridLine, { abs: [0, y], op: 0.62 }));
    return lines;
  };

  const dotBg = (w, hgt) => {
    const dots = [];
    for (let x = 28; x < w; x += 34) {
      for (let y = 28; y < hgt; y += 34) {
        dots.push(E(2.2, 2.2, '#C8D6E8', { abs: [x, y], op: 0.72 }));
      }
    }
    return dots;
  };

  const topNav = () =>
    H({
      width: 1440, height: 78, padding: [0, 64], fill: C.sunlit,
      alignItems: 'center', justifyContent: 'space_between',
      stroke: C.rule, strokeWidth: { bottom: 1 },
    }, [
      H({ gap: 11, alignItems: 'center' }, [
        IMG('./assets/logo-mark.png', 36, 35),
        IMG('./assets/logo-wordmark.png', 166, 21),
      ]),
      H({ gap: 24, alignItems: 'center' }, [
        ...['Home', 'Treatments', 'Stories', 'News', 'Research', 'Contact'].map((x) =>
          V({ gap: 4, alignItems: 'center' }, [
            t(x, { s: 15.5, w: x === 'Stories' ? 600 : 400, c: x === 'Stories' ? C.navy : C.inkSoft }),
            x === 'Stories'
              ? P('M2 5 Q15 1 30 4.5 T58 4', 42, 5, { vb: '0 0 60 8', stroke: C.coral, sw: 2.2 })
              : R(42, 5, '#00000000'),
          ])
        ),
        H({ height: 40, padding: [0, 18], cornerRadius: 20, fill: C.navy, alignItems: 'center' }, [
          u('Consult Now', { s: 13, w: 600, c: C.sunlit }),
        ]),
      ]),
    ]);

  const starRibbon = () =>
    H({ width: 1440, height: 56, fill: C.navy, justifyContent: 'center', alignItems: 'center', gap: 14 }, [
      solidStars(15, C.gold),
      u('5.0 rated on Google Reviews  ·  Healing Drops, North Delhi', { s: 14.5, w: 600, c: '#FAF7F0' }),
      u('Read on Google Maps ↗', { s: 13, w: 600, c: C.mint, under: true }),
    ]);

  // =========================================================================
  // BOARD 01 — Sketchbook V2 Option A: Featured Hero Letter + Stacked Pastel Postcards
  // =========================================================================
  const b01 = board({
    code: '01',
    title: 'Sketchbook V2 · Option A — Featured Patient Letter + Stacked Postcards',
    caption: 'Editorial scrapbook hierarchy: oversized spotlight patient letter on left with wax/ink stamp + stacked pastel cards on right',
    x: 0, y: 0, w: 1440, h: 1020, fill: '#FFFFFF',
    boardId: 'p8-board-01', screenId: 'p8-screen-01',
  }, [
    ...gridBg(1440, 1020),
    V({ width: 1440 }, [
      topNav(),
      starRibbon(),
      V({ width: 1440, padding: [42, 88, 48, 88], gap: 28 }, [
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'flex-end' }, [
          V({ gap: 6 }, [
            F({ width: 470, height: 62 }, [
              R(446, 22, C.hl, { abs: [4, 34], r: 4 }),
              h('Patient Stories & Notes', { abs: [6, 2], s: 52, c: C.navy }),
            ]),
            t('Verified Google reviews and recovery letters pinned to our clinic notebook.', { s: 18, c: C.inkSoft }),
          ]),
          h('start with this letter ↓', { s: 25, c: C.penRed, rot: -3 }),
        ]),

        H({ gap: 36, width: 'fill', alignItems: 'stretch' }, [
          // Left oversized Hero Letter (taped at two corners)
          F({ width: 616, height: 590 }, [
            V({
              abs: [10, 18], width: 596, height: 560, cornerRadius: 18, padding: [36, 36, 30, 36],
              fill: '#F1FAF3', stroke: C.navy, strokeWidth: 1.8, rot: -0.8, gap: 18,
              effect: shadow(0, 22, 42, '#14213d1e'),
            }, [
              H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
                H({ padding: [5, 12], cornerRadius: 999, fill: C.leafSoft, stroke: C.leaf, strokeWidth: 1 }, [
                  m('CHRONIC NEUROLOGICAL · FEATURED', { s: 10.5, c: C.leafDark }),
                ]),
                solidStars(16, C.gold),
              ]),
              d('“', { s: 72, lh: 0.65, c: C.leaf, op: 0.45 }),
              d('Finally found lasting relief after years of trying other doctors.', { s: 32, lh: 1.18, c: C.navy, width: 520 }),
              t('I had been struggling with a chronic neurological condition and had visited multiple doctors without lasting relief. Dr. Sheetal listened patiently to every detail, explained the approach clearly, and her treatment genuinely turned things around.', { s: 19, lh: 1.62, c: C.inkSoft, width: 520 }),
              // Highlighted takeaway line
              H({ padding: [10, 14], cornerRadius: 10, fill: '#FFE87255', width: 520 }, [
                h('“You leave feeling truly heard — never rushed.”', { s: 25, c: C.navy }),
              ]),
              H({ width: 'fill', padding: [14, 0, 0, 0], stroke: '#14213D26', strokeWidth: { top: 1 }, justifyContent: 'space_between', alignItems: 'center' }, [
                V({ gap: 2 }, [
                  h('Verified Patient', { s: 25, c: C.navy }),
                  m('GOOGLE REVIEW · NORTH DELHI', { s: 10.5, c: C.muted }),
                ]),
                H({ padding: [7, 14], cornerRadius: 999, fill: C.navy }, [
                  u('Read on Google ↗', { s: 12.5, w: 600, c: '#FFFFFF' }),
                ]),
              ]),
            ]),
            // Two diagonal corner tapes
            R(84, 22, '#FFE872D6', { abs: [-8, 22], rot: -34, stroke: '#14213D22', sw: 1 }),
            R(84, 22, '#9FE3C6D6', { abs: [538, 18], rot: 32, stroke: '#14213D22', sw: 1 }),
          ]),

          // Right two stacked pastel postcards + mini CTA card
          V({ width: 612, gap: 24 }, [
            F({ width: 612, height: 222 }, [
              V({
                abs: [6, 12], width: 600, height: 204, cornerRadius: 16, padding: [24, 26],
                fill: '#FFF9DF', stroke: C.navy, strokeWidth: 1.6, rot: 0.9, gap: 10,
                effect: shadow(0, 14, 28, '#14213d18'),
              }, [
                H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
                  solidStars(13, C.gold),
                  m('UNHURRIED LISTENING', { s: 10.5, c: C.inkSoft }),
                ]),
                d('Never rushed — explains everything in simple, clear terms', { s: 21, lh: 1.22, c: C.navy, width: 544 }),
                t('“Dr. Sheetal takes ample time during every consultation and explains conditions calmly. The clinic atmosphere itself feels peaceful.”', { s: 16, lh: 1.52, c: C.inkSoft, width: 544 }),
                h('— Verified Patient · Google Review', { s: 20, c: C.navy }),
              ]),
              R(82, 20, '#9FE3C6D0', { abs: [264, 3], rot: -2, stroke: '#14213D22', sw: 1 }),
            ]),

            F({ width: 612, height: 222 }, [
              V({
                abs: [6, 12], width: 600, height: 204, cornerRadius: 16, padding: [24, 26],
                fill: '#F2F6FD', stroke: C.navy, strokeWidth: 1.6, rot: -0.8, gap: 10,
                effect: shadow(0, 14, 28, '#14213d18'),
              }, [
                H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
                  solidStars(13, C.gold),
                  m('CLINICAL INTEGRITY', { s: 10.5, c: C.royal }),
                ]),
                d('Deep empathy paired with rare medical integrity', { s: 21, lh: 1.22, c: C.navy, width: 544 }),
                t('“Exceptional homoeopathic physician — deeply compassionate and honest, guiding you properly even when a concern needs a specialist.”', { s: 16, lh: 1.52, c: C.inkSoft, width: 544 }),
                h('— Verified Patient · Google Review', { s: 20, c: C.navy }),
              ]),
              R(82, 20, '#FDEFD6E6', { abs: [264, 3], rot: 1.8, stroke: '#14213D22', sw: 1 }),
            ]),

            // Compact pinned review CTA
            H({
              width: 600, padding: [18, 22], cornerRadius: 16, fill: C.sunlit,
              stroke: C.navy, strokeWidth: 1.5, justifyContent: 'space_between', alignItems: 'center',
            }, [
              V({ gap: 2 }, [
                d('Been to Healing Drops?', { s: 19, c: C.navy }),
                u('Share a quick note on Google.', { s: 13, c: C.inkSoft }),
              ]),
              H({ gap: 10 }, [
                H({ height: 40, padding: [0, 16], cornerRadius: 20, stroke: C.navy, strokeWidth: 1.5, alignItems: 'center' }, [
                  u('Write Review ↗', { s: 12.5, w: 600, c: C.navy }),
                ]),
                H({ height: 40, padding: [0, 18], cornerRadius: 20, fill: C.leaf, alignItems: 'center' }, [
                  u('Schedule consult', { s: 12.5, w: 600, c: '#FFFFFF' }),
                ]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 02 — Sketchbook V2 Option B: Postage-Stamp Postcards & Botanical Ink Stamps
  // =========================================================================
  const stampCard = (bg, stampBg, tag, title, quote, author, rot, iconName) =>
    F({ width: 396, height: 392 }, [
      V({
        abs: [8, 16], width: 380, height: 368, cornerRadius: 18, padding: [26, 24, 22, 24],
        fill: bg, stroke: C.navy, strokeWidth: 1.6, rot, gap: 14,
        effect: shadow(0, 16, 30, '#14213d1c'),
      }, [
        // Top row: stars + faux postage stamp seal
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'flex-start' }, [
          V({ gap: 6 }, [
            solidStars(14, C.gold),
            m(tag, { s: 10.5, ls: 1, c: C.inkSoft }),
          ]),
          // Postage stamp badge
          V({
            width: 58, height: 64, cornerRadius: 6, fill: stampBg,
            stroke: C.navy, strokeWidth: 1.2, dash: [3, 3],
            alignItems: 'center', justifyContent: 'center', gap: 3,
          }, [
            I(iconName, 18, C.leafDark),
            m('5.0★', { s: 10, c: C.navy }),
          ]),
        ]),
        d(title, { s: 21, lh: 1.22, c: C.navy, width: 328 }),
        t(quote, { s: 15.8, lh: 1.56, c: C.inkSoft, width: 328 }),
        H({ width: 'fill', padding: [12, 0, 0, 0], stroke: '#14213D22', strokeWidth: { top: 1 }, justifyContent: 'space_between', alignItems: 'center' }, [
          h(author, { s: 21, c: C.navy }),
          u('Google ↗', { s: 12.5, w: 600, c: C.royal }),
        ]),
      ]),
      // Corner diagonal washi tape
      R(78, 20, '#FFE872CC', { abs: [-4, 18], rot: -32, stroke: '#14213D22', sw: 1 }),
    ]);

  const b02 = board({
    code: '02',
    title: 'Sketchbook V2 · Option B — Botanical Postage-Stamp Postcards (Dot Grid)',
    caption: 'Warm sunlit dot-grid notebook · Corner-taped postcards with faux botanical 5.0★ postage stamps',
    x: 1660, y: 0, w: 1440, h: 980, fill: '#FFFDF7',
    boardId: 'p8-board-02', screenId: 'p8-screen-02',
  }, [
    ...dotBg(1440, 980),
    V({ width: 1440 }, [
      topNav(),
      starRibbon(),
      V({ width: 1440, padding: [46, 88, 52, 88], gap: 30 }, [
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'flex-end' }, [
          V({ gap: 8 }, [
            H({ gap: 10, alignItems: 'center' }, [
              H({ padding: [5, 12], cornerRadius: 999, fill: C.leafSoft }, [m('CLINIC POSTCARD WALL', { s: 11, c: C.leafDark })]),
              m('NORTH DELHI & GOOGLE MEET', { s: 11, c: C.muted }),
            ]),
            F({ width: 490, height: 62 }, [
              R(468, 22, C.hl, { abs: [4, 34], r: 4 }),
              h('Letters from Our Families', { abs: [6, 2], s: 52, c: C.navy }),
            ]),
          ]),
          // Taped 5.0 stat stamp
          H({ padding: [12, 20], cornerRadius: 14, fill: C.card, stroke: C.navy, strokeWidth: 1.5, gap: 12, alignItems: 'center', rot: 1.5, effect: shadow(0, 10, 22, '#14213d16') }, [
            d('5.0', { s: 32, c: C.leaf }),
            V({ gap: 2 }, [solidStars(13, C.gold), m('VERIFIED ON GOOGLE', { s: 10, c: C.muted })]),
          ]),
        ]),
        H({ gap: 36, width: 'fill', justifyContent: 'space_between' }, [
          stampCard('#F1FAF3', '#FFFFFF', 'CHRONIC & NEURO', 'Finally found lasting relief after years of trying other doctors', '“Struggled with a chronic neurological condition across multiple doctors. Dr. Sheetal listened patiently and her treatment genuinely turned things around.”', 'Verified Patient', -1.1, 'sparkles'),
          stampCard('#FFF9DF', '#FFFFFF', 'UNHURRIED CARE', 'Never rushed — explains everything in simple, clear terms', '“Takes ample time during every appointment, listens without dismissing a single worry, and explains everything calmly.”', 'Verified Patient', 0.9, 'heart'),
          stampCard('#F2F6FD', '#FFFFFF', 'HONEST GUIDANCE', 'Deep empathy paired with rare medical integrity', '“Exceptional physician — accurate remedies paired with honest guidance even when another specialist is needed.”', 'Verified Patient', -0.7, 'leaf'),
        ]),
        H({ width: 'fill', justifyContent: 'center', gap: 16, padding: [6, 0, 0, 0] }, [
          H({ height: 46, padding: [0, 22], cornerRadius: 23, stroke: C.navy, strokeWidth: 1.5, fill: C.card, alignItems: 'center' }, [
            u('Read all reviews on Google Maps ↗', { s: 13.5, w: 600, c: C.navy }),
          ]),
          H({ height: 46, padding: [0, 24], cornerRadius: 23, fill: C.leaf, alignItems: 'center' }, [
            u('Schedule video consult', { s: 13.5, w: 600, c: '#FFFFFF' }),
          ]),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 03 — Sketchbook V2 Option C: Annotated Lab-Margin Case Journal (Bridges Research + Stories)
  // =========================================================================
  const journalEntry = (num, tag, title, quoteStart, quoteHi, quoteEnd, author) =>
    H({
      width: 'fill', padding: [26, 0], stroke: '#DCE4EE', strokeWidth: { top: 1.2 },
      gap: 28, alignItems: 'flex-start',
    }, [
      V({ width: 58, alignItems: 'center', gap: 4 }, [
        h(num, { s: 34, c: C.penRed }),
        m('5.0★', { s: 10.5, c: C.gold }),
      ]),
      V({ width: 960, gap: 10 }, [
        H({ gap: 12, alignItems: 'center' }, [
          solidStars(13, C.gold),
          H({ padding: [3, 10], cornerRadius: 999, fill: C.leafSoft }, [m(tag, { s: 10.5, c: C.leafDark })]),
        ]),
        d(title, { s: 25, lh: 1.22, c: C.navy, width: 920 }),
        V({ gap: 6, width: 920 }, [
          t(quoteStart, { s: 17.5, lh: 1.58, c: C.inkSoft, width: 900 }),
          H({ padding: [4, 10], cornerRadius: 6, fill: '#FFE87299' }, [
            t(quoteHi, { s: 17.5, w: 500, c: C.navy, italic: true }),
          ]),
          quoteEnd ? t(quoteEnd, { s: 17.5, lh: 1.58, c: C.inkSoft, width: 900 }) : null,
        ]),
        H({ gap: 18, alignItems: 'center', padding: [4, 0, 0, 0] }, [
          h(`— ${author}`, { s: 22, c: C.navy }),
          u('Verified on Google Maps ↗', { s: 12.5, w: 600, c: C.royal }),
        ]),
      ]),
    ]);

  const b03 = board({
    code: '03',
    title: 'Sketchbook V2 · Option C — Annotated Clinic Notebook (Binder Holes + Highlighter Swipes)',
    caption: 'Unifies Research Lab-Notebook & Stories: punched binder sheet, red margin line, and yellow highlighter on key patient lines',
    x: 0, y: 1120, w: 1440, h: 1060, fill: '#F6F2E8',
    boardId: 'p8-board-03', screenId: 'p8-screen-03',
  }, [
    V({ width: 1440 }, [
      topNav(),
      starRibbon(),
      // Centered notebook sheet
      H({ width: 1440, padding: [36, 96, 48, 96] }, [
        F({
          width: 1248, height: 830, cornerRadius: 16, clip: true, fill: '#FFFFFF',
          stroke: '#DCE4EE', strokeWidth: 1.5, effect: shadow(0, 22, 48, '#14213d22'),
        }, [
          ...gridBg(1248, 830),
          // Vertical red notebook margin rule
          R(1.5, 830, '#D92A5E66', { abs: [92, 0] }),
          // Punched binder holes
          ...[120, 405, 690].map((y) => E(18, 18, '#F6F2E8', { abs: [34, y], stroke: '#C8D2DE', sw: 1.5 })),
          V({ abs: [128, 36], width: 1064, gap: 16 }, [
            H({ width: 'fill', justifyContent: 'space_between', alignItems: 'flex-end', padding: [0, 0, 10, 0] }, [
              V({ gap: 6 }, [
                F({ width: 410, height: 58 }, [
                  R(388, 22, C.hl, { abs: [4, 30], r: 4 }),
                  h('Patient Reflections', { abs: [6, 0], s: 50, c: C.navy }),
                ]),
                t('Verbatim notes from families cared for at Healing Drops, with key moments highlighted.', { s: 17, c: C.inkSoft }),
              ]),
              h('5.0 ★ on Google!', { s: 28, c: C.penRed, rot: -2.5 }),
            ]),
            journalEntry(
              '01.', 'CHRONIC NEUROLOGICAL',
              'Finally found lasting relief after years of trying other doctors',
              '“I had been struggling with a chronic neurological condition and had visited multiple doctors without lasting relief.”',
              '“Dr. Sheetal listened patiently to every detail, and her treatment genuinely turned things around.”',
              '', 'Verified Patient · Google Review'
            ),
            journalEntry(
              '02.', 'UNHURRIED LISTENING',
              'Never rushed — explains everything in simple, clear terms',
              '“Dr. Sheetal takes ample time during every consultation without dismissing a single concern.”',
              '“She explains medical conditions in a calm, easy-to-understand way — the clinic feels peaceful.”',
              '', 'Verified Patient · Google Review'
            ),
            journalEntry(
              '03.', 'HONEST CLINICAL JUDGMENT',
              'Deep empathy paired with rare medical integrity',
              '“An exceptional homoeopathic physician with accurate, thoughtful treatment.”',
              '“Deeply compassionate and honest — guiding you properly even if another specialist is needed.”',
              '', 'Verified Patient · Google Review'
            ),
          ]),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 04 — Sketchbook V2 Option D: Offset Watercolor Pinboard (pins-xi × Board 02)
  // =========================================================================
  const washCard = (washCol, tag, title, quote, author, rot) =>
    F({ width: 404, height: 350 }, [
      // Offset watercolor wash backing (matches news.html signature!)
      R(380, 322, washCol, { abs: [18, 20], r: 22, rot: rot * 1.1, op: 0.55 }),
      V({
        abs: [6, 8], width: 380, height: 322, cornerRadius: 20, padding: [24, 24, 20, 24],
        fill: C.card, stroke: C.navy, strokeWidth: 2, rot, gap: 12,
      }, [
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
          H({ padding: [4, 11], cornerRadius: 999, fill: washCol, op: 0.7 }, [
            h(tag, { s: 18, c: C.navy }),
          ]),
          solidStars(13, C.gold),
        ]),
        d(title, { s: 20, lh: 1.24, c: C.navy, width: 328 }),
        t(quote, { s: 15.5, lh: 1.54, c: C.inkSoft, width: 328 }),
        H({ width: 'fill', padding: [10, 0, 0, 0], stroke: '#14213D22', strokeWidth: { top: 1 }, justifyContent: 'space_between', alignItems: 'center' }, [
          h(author, { s: 20, c: C.navy }),
          u('Google ↗', { s: 12.5, w: 600, c: C.leafDark }),
        ]),
      ]),
    ]);

  const b04 = board({
    code: '04',
    title: 'Sketchbook V2 · Option D — Offset Watercolor Wash Pinboard (Matches News Board)',
    caption: 'Shares News moodboard’s signature offset watercolor washes & crisp ink frames + Polaroid 5.0★ badge',
    x: 1660, y: 1120, w: 1440, h: 980, fill: '#F6F1E7',
    boardId: 'p8-board-04', screenId: 'p8-screen-04',
  }, [
    ...gridBg(1440, 980),
    V({ width: 1440 }, [
      topNav(),
      starRibbon(),
      V({ width: 1440, padding: [42, 84, 48, 84], gap: 28 }, [
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
          V({ gap: 6 }, [
            F({ width: 470, height: 64 }, [
              R(448, 22, C.hl, { abs: [4, 36], r: 4 }),
              h('Healing Stories Wall', { abs: [6, 2], s: 54, c: C.navy }),
            ]),
            t('Pinned notes from real patients — verified on Google Reviews.', { s: 18, c: C.inkSoft }),
          ]),
          // Mini Polaroid rating badge + Dr. Sheetal thumbnail
          H({
            padding: [10, 16], cornerRadius: 14, fill: '#FFFFFF', stroke: C.navy, strokeWidth: 1.6,
            gap: 14, alignItems: 'center', rot: 1.6, effect: shadow(0, 14, 26, '#14213d1c'),
          }, [
            IMG('./assets/dr-sheetal-portrait-circle.png', 54, 54),
            V({ gap: 2 }, [
              H({ gap: 8, alignItems: 'center' }, [d('5.0', { s: 24, c: C.navy }), solidStars(13, C.gold)]),
              h('Thank you for trusting us!', { s: 20, c: C.penRed }),
            ]),
          ]),
        ]),
        H({ gap: 30, width: 'fill', justifyContent: 'space_between' }, [
          washCard('#9FE3C6', 'Chronic Care', 'Finally found lasting relief after years of trying other doctors', '“Struggled with a chronic neurological condition across multiple doctors. Dr. Sheetal listened patiently and her treatment genuinely turned things around.”', 'Verified Patient', -1.2),
          washCard('#F8BEAA', 'Listening', 'Never rushed — explains everything in simple, clear terms', '“Takes ample time during every consultation, listens without dismissing a single concern, and explains conditions calmly.”', 'Verified Patient', 1.1),
          washCard('#B7CEEE', 'Integrity', 'Deep empathy paired with rare medical integrity', '“Exceptional physician with accurate treatment, deeply compassionate and honest — guiding you properly at every step.”', 'Verified Patient', -0.9),
        ]),
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center', padding: [10, 8, 0, 8] }, [
          h('3,000+ families cared for in North Delhi & online', { s: 26, c: C.navy }),
          H({ gap: 14 }, [
            H({ height: 44, padding: [0, 20], cornerRadius: 22, fill: C.card, stroke: C.navy, strokeWidth: 1.6, alignItems: 'center' }, [
              u('Write a Google Review ↗', { s: 13.5, w: 600, c: C.navy }),
            ]),
            H({ height: 44, padding: [0, 22], cornerRadius: 22, fill: C.leaf, alignItems: 'center' }, [
              u('Schedule video consult', { s: 13.5, w: 600, c: '#FFFFFF' }),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 05 — Sketchbook V2 Option E: Polaroid Doctor Intro + Stitched Envelope Review Shelf
  // =========================================================================
  const envelopeCard = (accent, tag, title, quote, author) =>
    V({
      width: 392, cornerRadius: 20, fill: C.card, stroke: C.navy, strokeWidth: 1.5, clip: true,
      effect: shadow(0, 16, 34, '#14213d18'),
    }, [
      // Top airmail / botanical ribbon stripe
      R(392, 8, accent),
      V({ padding: [22, 24, 22, 24], gap: 12 }, [
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
          solidStars(14, C.gold),
          H({ padding: [3, 10], cornerRadius: 999, fill: C.sunlit, stroke: C.ruleStrong, strokeWidth: 1 }, [
            m(tag, { s: 10, c: C.navy }),
          ]),
        ]),
        d(title, { s: 21, lh: 1.24, c: C.navy, width: 342 }),
        t(quote, { s: 15.8, lh: 1.58, c: C.inkSoft, width: 342 }),
        H({ width: 'fill', padding: [12, 0, 0, 0], stroke: C.rule, strokeWidth: { top: 1 }, justifyContent: 'space_between', alignItems: 'center' }, [
          H({ gap: 8, alignItems: 'center' }, [
            E(10, 10, accent),
            h(author, { s: 21, c: C.navy }),
          ]),
          u('Google ↗', { s: 12.5, w: 600, c: C.royal }),
        ]),
      ]),
    ]);

  const b05 = board({
    code: '05',
    title: 'Sketchbook V2 · Option E — Sunlit Envelope Cards + Taped Doctor Gratitude Note',
    caption: 'Cleanest high-trust hybrid: sunlit cream top with taped gratitude note + crisp color-banded envelope review cards',
    x: 0, y: 2280, w: 1440, h: 980, fill: C.sunlit,
    boardId: 'p8-board-05', screenId: 'p8-screen-05',
  }, [
    V({ width: 1440 }, [
      topNav(),
      starRibbon(),
      V({ width: 1440, padding: [46, 88, 52, 88], gap: 32 }, [
        // Top split header with taped yellow gratitude note
        H({ width: 'fill', justifyContent: 'space_between', alignItems: 'center' }, [
          V({ width: 720, gap: 10 }, [
            m('VERIFIED GOOGLE REVIEWS · HEALING DROPS', { s: 12, ls: 2, c: C.leafDark }),
            F({ width: 510, height: 64 }, [
              R(486, 22, C.hl, { abs: [4, 34], r: 4 }),
              h('Words from Our Patients', { abs: [6, 0], s: 54, c: C.navy }),
            ]),
            t('Real stories of gentle, steady recovery — from North Delhi clinic visits and 1-hour Google Meet consultations.', { s: 18, lh: 1.56, c: C.inkSoft, width: 650 }),
          ]),
          // Taped yellow gratitude sticky note
          F({ width: 360, height: 158 }, [
            V({
              abs: [8, 16], width: 344, height: 134, cornerRadius: 12, padding: [20, 22],
              fill: '#FFF6BE', stroke: '#D4B84A', strokeWidth: 1.5, rot: 1.8, gap: 6,
              effect: shadow(0, 12, 24, '#14213d18'),
            }, [
              t('“Every review reminds me why unhurried listening is the heart of healing.”', { s: 16, lh: 1.45, c: C.navy, italic: true, width: 298 }),
              h('— Dr. Sheetal Jain', { s: 24, c: C.penRed }),
            ]),
            R(80, 20, '#9FE3C6D6', { abs: [138, 6], rot: -2, stroke: '#13803A33', sw: 1 }),
          ]),
        ]),

        // 3 Color-Banded Envelope Cards
        H({ gap: 36, width: 'fill', justifyContent: 'space_between' }, [
          envelopeCard(C.leaf, 'CHRONIC & NEURO', 'Finally found lasting relief after years of trying other doctors', '“I had been struggling with a chronic neurological condition across multiple doctors. Dr. Sheetal listened patiently and her treatment genuinely turned things around.”', 'Verified Patient'),
          envelopeCard(C.ochre, 'UNHURRIED CARE', 'Never rushed — explains everything in simple, clear terms', '“Dr. Sheetal takes ample time during every consultation, listens carefully without dismissing a single concern, and explains everything calmly.”', 'Verified Patient'),
          envelopeCard(C.royal, 'CLINICAL INTEGRITY', 'Deep empathy paired with rare medical integrity', '“Exceptional homoeopathic physician — accurate remedies paired with genuine compassion and honest guidance whenever a specialist is needed.”', 'Verified Patient'),
        ]),

        // Clean bottom CTA strip
        H({
          width: 'fill', padding: [20, 28], cornerRadius: 18, fill: C.card,
          stroke: C.ruleStrong, strokeWidth: 1.5, justifyContent: 'space_between', alignItems: 'center',
        }, [
          H({ gap: 14, alignItems: 'center' }, [
            solidStars(16, C.gold),
            u('5.0 ★ on Google Reviews  ·  Read all reviews or share your experience', { s: 14.5, w: 600, c: C.navy }),
          ]),
          H({ gap: 12 }, [
            H({ height: 42, padding: [0, 18], cornerRadius: 21, stroke: C.navy, strokeWidth: 1.5, alignItems: 'center' }, [
              u('Write a Google Review ↗', { s: 13, w: 600, c: C.navy }),
            ]),
            H({ height: 42, padding: [0, 20], cornerRadius: 21, fill: C.leaf, alignItems: 'center' }, [
              u('Schedule video consult', { s: 13, w: 600, c: '#FFFFFF' }),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]);

  return {
    doc: doc({
      fileToken: 'hd-prop-08-stories-sketchbook-v2',
      pageId: 'page-p8',
      pageName: 'Stories Sketchbook V2 (5 Upgraded Variations)',
      variables: {
        sunlit: color(C.sunlit),
        navy: color(C.navy),
        leaf: color(C.leaf),
        'font-display': str(disp),
        'font-body': str(body),
      },
      boards: [b01, b02, b03, b04, b05],
    }),
    renders: ['p8-board-01', 'p8-board-02', 'p8-board-03', 'p8-board-04', 'p8-board-05'],
  };
}
