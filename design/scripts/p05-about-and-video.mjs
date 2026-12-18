// Proposal 05 (.pen only for now):
//   Board 01 — "In Dr. Sheetal's own words" Video Reels & Social Section (placeholder until videos are filmed)
//   Boards 02–06 — 5 About Section Design Ideas (matching Sunlit Hero + HomeoHeals Sketchbook registers)
//   Board 07 — 5 Homepage Location / Placement Options for the About Section
import { makeKit } from './lib.mjs';

export function build() {
  const k = makeKit('a');
  const { F, V, H, T, I, R, E, P, IMG, shadow, board, color, str, doc } = k;

  const C = {
    sunlit: '#FFF9EE',
    warmSun: '#FDEFD6',
    linen: '#F5EBD8',
    card: '#FFFDF8',
    navy: '#14213D',
    inkSoft: '#3D485E',
    muted: '#5D6A7E',
    rule: '#E6DAC4',
    ruleStrong: '#D4C4A8',
    royal: '#193E8A',
    leaf: '#13803A',
    leafSoft: '#E3F0E2',
    sage: '#E6F3EA',
    coral: '#F26450',
    mint: '#9FE3C6',
    blue: '#6F8FC4',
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
  const m = (s, o = {}) => T(s, { f: mono, c: C.navy, s: 13, ...o });

  const pill = (label, bg = C.navy, fg = C.sunlit) =>
    H({ height: 44, padding: [0, 22], cornerRadius: 22, fill: bg, alignItems: 'center', gap: 8 }, [
      I('message-circle', 15, fg),
      u(label, { s: 13.5, w: 600, c: fg }),
    ]);

  const gridBg = (w, hgt) => {
    const lines = [];
    for (let x = 26; x < w; x += 26) lines.push(R(1, hgt, C.gridLine, { abs: [x, 0], op: 0.65 }));
    for (let y = 26; y < hgt; y += 26) lines.push(R(w, 1, C.gridLine, { abs: [0, y], op: 0.65 }));
    return lines;
  };

  // =========================================================================
  // BOARD 01 — "In Dr. Sheetal's own words." Video & Social Section (.pen only)
  // =========================================================================
  const reelCard = (caption, subCap, tint, badgeText) =>
    V({ width: 256, gap: 10 }, [
      F({
        width: 256, height: 420, cornerRadius: 18, clip: true, fill: tint,
        stroke: C.ruleStrong, strokeWidth: 1, effect: shadow(0, 14, 28, '#14213d1c'),
      }, [
        IMG('./assets/dr-sheetal-reel-frame.png', 256, 420, { mode: 'cover', abs: [0, 0] }),
        // Soft bottom gradient scrim for legible caption pill & play button
        R(256, 150, {
          type: 'gradient', gradientType: 'linear', rotation: 180,
          colors: [{ color: '#14213D00', position: 0 }, { color: '#14213DC8', position: 1 }],
        }, { abs: [0, 270] }),
        // Topic pill at top-left
        H({
          abs: [14, 14], padding: [5, 11], cornerRadius: 999,
          fill: '#FFFDF8E6', stroke: C.ruleStrong, strokeWidth: 1,
        }, [
          m(badgeText, { s: 11, c: C.navy }),
        ]),
        // Subtitle caption strip (mimics real Reel captions)
        H({
          abs: [24, 304], width: 208, padding: [6, 10], cornerRadius: 8,
          fill: '#14213DD6', justifyContent: 'center',
        }, [
          u(subCap, { s: 12.5, w: 600, c: '#FFFFFF', align: 'center' }),
        ]),
        // Play button badge bottom-left
        F({
          abs: [16, 356], width: 46, height: 46, cornerRadius: 23,
          fill: '#FFFFFF', effect: shadow(0, 6, 14, '#14213d40'),
        }, [
          P('M18 14 L32 23 L18 32 Z', 46, 46, { vb: '0 0 46 46', fill: C.navy, abs: [0, 0] }),
        ]),
        // Duration pill bottom-right
        H({ abs: [188, 368], padding: [4, 9], cornerRadius: 999, fill: '#14213DB8' }, [
          m('0:58', { s: 11, c: '#FFFFFF' }),
        ]),
      ]),
      u(caption, { s: 14.5, w: 600, c: C.navy }),
    ]);

  const b01 = board({
    code: '01',
    title: "Video Section — \"In Dr. Sheetal's own words\" (.pen only)",
    caption: 'Planned vertical 9:16 Reels + Instagram/YouTube hub (hold until videos are filmed)',
    x: 0, y: 0, w: 1440, h: 660, fill: C.sunlit,
    boardId: 'p5-board-01', screenId: 'p5-screen-01',
  }, [
    H({ abs: [80, 72], width: 1280, gap: 64, alignItems: 'center' }, [
      // Left editorial column
      V({ width: 400, gap: 26 }, [
        V({ gap: 2 }, [
          d("In Dr. Sheetal's", { s: 52, lh: 1.06, ls: -1.1, c: C.navy }),
          d('own words.', { s: 52, lh: 1.08, ls: -0.9, c: C.leaf, italic: true }),
        ]),
        H({ gap: 10, alignItems: 'center' }, [
          I('instagram', 18, C.leaf),
          u('Instagram · @healingdrops.homeo ↗', { s: 14.5, w: 600, c: C.leaf }),
        ]),
        V({ width: 'fill', gap: 0 }, [
          ...[
            'Why homoeopathy takes a full hour',
            'My years at NHMC Delhi & Lucknow',
            'What happens in your first follow-up',
          ].map((label) =>
            H({
              width: 'fill', padding: [16, 0], justifyContent: 'space_between', alignItems: 'center',
              stroke: C.ruleStrong, strokeWidth: { top: 1 },
            }, [
              u(label, { s: 15, c: C.inkSoft }),
              u('↗', { s: 15, c: C.muted }),
            ])
          ),
        ]),
        H({ padding: [8, 14], cornerRadius: 999, fill: C.leafSoft, alignItems: 'center', gap: 8 }, [
          I('video', 14, C.leaf),
          m('FUTURE SECTION · AWAITING 3 SHORT VIDEOS', { s: 11, c: C.leaf }),
        ]),
      ]),

      // Right 3-card vertical Reels shelf
      V({ gap: 16 }, [
        H({ gap: 10, alignItems: 'center' }, [
          I('youtube', 20, C.penRed),
          u('YouTube · Dr. Sheetal Jain ↗', { s: 14.5, w: 600, c: C.navy }),
        ]),
        H({ gap: 20 }, [
          reelCard('Why homoeopathy takes 60 min', '“We listen to the whole story”', C.sage, 'CASE-TAKING'),
          reelCard('Thyroid & daily rhythm', '“Treat the root, not just TSH”', C.warmSun, 'CHRONIC'),
          reelCard('3 gentle habits for skin', '“Calm flares without steroids”', C.leafSoft, 'SKIN CARE'),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 02 — About Idea 1: Editorial Split & Story Card (Warm Sunlit)
  // =========================================================================
  const b02 = board({
    code: '02',
    title: 'About Idea 1 — Editorial Split & Story Card',
    caption: 'Warm sunlit paper · Tall sage portrait · Closest to Sameer Vermani reference, tuned to Healing Drops',
    x: 1660, y: 0, w: 1440, h: 720, fill: C.sunlit,
    boardId: 'p5-board-02', screenId: 'p5-screen-02',
  }, [
    H({ abs: [96, 68], width: 1248, gap: 84, alignItems: 'center' }, [
      // Left tall rounded portrait on soft sage
      F({
        width: 470, height: 580, cornerRadius: 22, clip: true, fill: C.sage,
        stroke: C.ruleStrong, strokeWidth: 1.5, effect: shadow(0, 20, 44, '#14213d1c'),
      }, [
        IMG('./assets/dr-sheetal-portrait-sage.png', 470, 580, { mode: 'cover', abs: [0, 0] }),
      ]),
      // Right story column
      V({ width: 640, gap: 18 }, [
        IMG('./assets/logo-mark.png', 36, 35),
        m('ABOUT', { s: 12, ls: 2.2, c: C.leaf }),
        H({ gap: 10, alignItems: 'baseline' }, [
          d('Dr. Sheetal Jain,', { s: 44, ls: -0.8, c: C.navy }),
          d('BHMS, MD', { s: 40, c: C.leaf, italic: true }),
        ]),
        t('Many patients arrive after years of temporary relief and hurried appointments. They are not looking for another quick prescription — they want a doctor who takes the time to understand what is driving their symptoms.', { s: 18.5, lh: 1.62, c: C.inkSoft, width: 610 }),
        t('Trained at Nehru Homoeopathic Medical College, Delhi (BHMS) and National Homoeopathic Medical College, Lucknow (MD), Dr. Sheetal has cared for 3,000+ families over 10+ years of clinical practice — combining classical constitutional homoeopathy with unhurried listening.', { s: 18.5, lh: 1.62, c: C.inkSoft, width: 610 }),
        H({ padding: [6, 0], gap: 6, alignItems: 'center' }, [
          u('Consult with Dr. Sheetal →', { s: 15, w: 600, c: C.royal, under: true }),
        ]),
        // Mini future video-story preview strip (from reference)
        H({
          marginTop: 4, padding: [10, 14], cornerRadius: 14, fill: C.card,
          stroke: C.ruleStrong, strokeWidth: 1, gap: 14, alignItems: 'center',
        }, [
          F({ width: 58, height: 58, cornerRadius: 10, clip: true, fill: C.sage }, [
            IMG('./assets/dr-sheetal-portrait-sage.png', 58, 58, { mode: 'cover', abs: [0, 0] }),
            F({ abs: [6, 34], width: 20, height: 20, cornerRadius: 10, fill: '#FFFFFF' }, [
              P('M8 6 L15 10 L8 14 Z', 20, 20, { vb: '0 0 20 20', fill: C.navy, abs: [0, 0] }),
            ]),
          ]),
          V({ gap: 2 }, [
            u('Watch a 1-minute introduction', { s: 14, w: 600, c: C.navy }),
            u('Coming soon · Inside the North Delhi clinic', { s: 12.5, c: C.muted }),
          ]),
        ]),
        m('DR. SHEETAL JAIN · BHMS (DELHI) · MD (LUCKNOW)', { s: 11.5, ls: 1.6, c: C.muted }),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 03 — About Idea 2: Taped Sketchbook Polaroid & Margin Notes
  // =========================================================================
  const b03 = board({
    code: '03',
    title: 'About Idea 2 — Taped Sketchbook Polaroid & Margin Notes',
    caption: 'Grid-paper canvas · Bridges Hero Polaroid + HomeoHeals handwritten moodboard',
    x: 0, y: 840, w: 1440, h: 700, fill: '#FFFFFF',
    boardId: 'p5-board-03', screenId: 'p5-screen-03',
  }, [
    ...gridBg(1440, 700),
    // Soft sunlit highlight wash top-left
    E(420, 420, '#FFE87226', { abs: [60, 80] }),
    H({ abs: [96, 74], width: 1248, gap: 86, alignItems: 'center' }, [
      // Left Polaroid frame taped with yellow washi tape
      F({ width: 430, height: 540 }, [
        F({
          abs: [18, 26], width: 392, height: 472, cornerRadius: 6, fill: '#FFFFFF',
          stroke: '#14213D22', strokeWidth: 1.5, rot: -2,
          effect: shadow(0, 22, 42, '#14213d26'),
        }, [
          F({ abs: [18, 18], width: 356, height: 376, cornerRadius: 3, clip: true, fill: C.sage }, [
            IMG('./assets/dr-sheetal-portrait-sage.png', 356, 376, { mode: 'cover', abs: [0, 0] }),
          ]),
          h('Dr. Sheetal Jain', { abs: [18, 418], width: 356, s: 34, c: C.navy, align: 'center' }),
        ]),
        // Yellow washi tape across top
        R(108, 28, '#FFE872D9', { abs: [160, 12], rot: 2.2, stroke: '#14213D22', sw: 1 }),
        // Red margin note
        h('3,000+ families cared for!', { abs: [224, 504], s: 25, c: C.penRed, rot: -3.5 }),
      ]),
      // Right handwritten-header bio
      V({ width: 660, gap: 18 }, [
        F({ width: 410, height: 64 }, [
          R(392, 24, C.hl, { abs: [4, 34], r: 4 }),
          h('Meet Dr. Sheetal Jain', { abs: [6, 2], s: 52, c: C.navy }),
        ]),
        t('Every case at Healing Drops starts with an unhurried 60 to 90 minute conversation — listening to your health history, daily rhythm, and emotional triggers before choosing a single remedy.', { s: 19, lh: 1.6, c: C.inkSoft, width: 630 }),
        t('An alumna of Nehru Homoeopathic Medical College (Delhi) and NHMC (Lucknow), Dr. Sheetal has spent over a decade guiding families gently through thyroid, skin, respiratory, hormonal, and chronic concerns.', { s: 18.5, lh: 1.6, c: C.inkSoft, width: 630 }),
        H({ gap: 10, padding: [6, 0] }, [
          H({ padding: [8, 14], cornerRadius: 999, fill: C.leafSoft, stroke: C.leaf, strokeWidth: 1 }, [
            m('10+ YEARS PRACTICE', { s: 12, c: C.leaf }),
          ]),
          H({ padding: [8, 14], cornerRadius: 999, fill: C.warmSun, stroke: C.ochre, strokeWidth: 1 }, [
            m('BHMS · NHMC DELHI', { s: 12, c: C.navy }),
          ]),
          H({ padding: [8, 14], cornerRadius: 999, fill: '#E4ECF9', stroke: C.blue, strokeWidth: 1 }, [
            m('MD · NHMC LUCKNOW', { s: 12, c: C.royal }),
          ]),
        ]),
        H({ gap: 18, alignItems: 'center', padding: [6, 0] }, [
          pill('Consult Now', C.navy, C.sunlit),
          u('Read daily HomeoHeals notes →', { s: 14.5, w: 600, c: C.royal, under: true }),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 04 — About Idea 3: Botanical Medallion & Credential Ledger
  // =========================================================================
  const b04 = board({
    code: '04',
    title: 'About Idea 3 — Botanical Medallion & Credential Ledger',
    caption: 'Honors the circular pamphlet cutout · Crisp sunlit editorial + 3-row NHMC credential ledger',
    x: 1660, y: 840, w: 1440, h: 680, fill: C.sunlit,
    boardId: 'p5-board-04', screenId: 'p5-screen-04',
  }, [
    H({ abs: [96, 76], width: 1248, gap: 80, alignItems: 'center' }, [
      // Left circular botanical medallion (matches pamphlet_preview.png)
      F({ width: 456, height: 500 }, [
        // Outer dashed botanical halo
        E(436, 436, null, { abs: [10, 12], stroke: C.leaf, sw: 1.5, dash: [6, 7], op: 0.5 }),
        E(410, 410, C.sage, { abs: [23, 25], stroke: C.ruleStrong, sw: 1.5 }),
        IMG('./assets/dr-sheetal-portrait-circle.png', 404, 404, { abs: [26, 28] }),
        // Floating trust pill anchored at bottom of circle
        H({
          abs: [68, 412], padding: [11, 20], cornerRadius: 999, fill: C.navy,
          effect: shadow(0, 12, 24, '#14213d30'), gap: 12, alignItems: 'center',
        }, [
          m('10+ YEARS', { s: 12.5, c: C.mint }),
          R(1, 14, '#FFFFFF44'),
          m('3,000+ PATIENTS', { s: 12.5, c: '#FFFFFF' }),
        ]),
      ]),
      // Right story + structured credential ledger
      V({ width: 680, gap: 20 }, [
        m('YOUR PHYSICIAN', { s: 12, ls: 2.2, c: C.leaf }),
        d('Dr. Sheetal Jain', { s: 46, ls: -0.9, c: C.navy }),
        t('Classical homoeopathic care grounded in listening, clinical rigour, and gentle remedies tailored to each individual — in person in North Delhi and on Google Meet.', { s: 19, lh: 1.58, c: C.inkSoft, width: 650 }),
        V({ width: 650, gap: 0 }, [
          ...[
            ['BHMS', 'Nehru Homoeopathic Medical College, New Delhi'],
            ['MD (Hom.)', 'National Homoeopathic Medical College, Lucknow'],
            ['Practice', 'Healing Drops Clinic, North Delhi · 10+ yrs · 3,000+ patients'],
          ].map(([kLbl, vLbl]) =>
            H({
              width: 'fill', padding: [14, 0], gap: 22, alignItems: 'baseline',
              stroke: C.ruleStrong, strokeWidth: { top: 1 },
            }, [
              m(kLbl, { s: 13, c: C.leaf, width: 108 }),
              u(vLbl, { s: 15, w: 500, c: C.navy }),
            ])
          ),
        ]),
        H({ gap: 18, alignItems: 'center', padding: [6, 0] }, [
          pill('Consult Now', C.leaf, '#FFFFFF'),
          u('Clinic timings & directions →', { s: 14.5, w: 600, c: C.royal, under: true }),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 05 — About Idea 4: Deep Navy Contrast Portrait Band
  // =========================================================================
  const b05 = board({
    code: '05',
    title: 'About Idea 4 — Deep Navy Contrast Portrait Band',
    caption: 'Matches the deep-navy Consultation Steps band · High-authority editorial alcove',
    x: 0, y: 1660, w: 1440, h: 680, fill: C.navy,
    boardId: 'p5-board-05', screenId: 'p5-screen-05',
  }, [
    E(520, 520, '#9FE3C618', { abs: [940, -140] }),
    H({ abs: [96, 68], width: 1248, gap: 82, alignItems: 'center' }, [
      // Left arched cream alcove holding Dr. Sheetal
      F({
        width: 440, height: 540, cornerRadius: [220, 220, 24, 24], clip: true,
        fill: C.sage, stroke: '#9FE3C666', strokeWidth: 2,
        effect: shadow(0, 24, 48, '#080e1c66'),
      }, [
        IMG('./assets/dr-sheetal-portrait-sage.png', 440, 540, { mode: 'cover', abs: [0, 0] }),
      ]),
      // Right cream-on-navy editorial copy
      V({ width: 670, gap: 20 }, [
        m('ABOUT DR. SHEETAL JAIN', { s: 12, ls: 2.2, c: C.mint }),
        d('“Every consultation begins with unhurried listening.”', { s: 42, lh: 1.12, ls: -0.7, c: '#FAF7F0', width: 640 }),
        t('With a BHMS from Nehru Homoeopathic Medical College, Delhi and an MD from NHMC, Lucknow, Dr. Sheetal brings over a decade of calm, root-cause clinical care to 3,000+ patients across India and abroad.', { s: 18.5, lh: 1.62, c: '#FAF7F0CC', width: 620 }),
        H({ width: 620, padding: [18, 0], stroke: '#FAF7F028', strokeWidth: { top: 1, bottom: 1 }, gap: 36 }, [
          V({ gap: 3 }, [d('10+ yrs', { s: 28, c: C.mint }), u('Clinical practice', { s: 12.5, c: '#FAF7F0B8' })]),
          V({ gap: 3 }, [d('3,000+', { s: 28, c: C.mint }), u('Patients cared for', { s: 12.5, c: '#FAF7F0B8' })]),
          V({ gap: 3 }, [d('NHMC', { s: 28, c: C.mint }), u('Delhi & Lucknow', { s: 12.5, c: '#FAF7F0B8' })]),
        ]),
        H({ gap: 18, alignItems: 'center' }, [
          pill('Consult Now', C.mint, C.navy),
          u('See consultation options →', { s: 14.5, w: 600, c: C.mint, under: true }),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 06 — About Idea 5: Compact Dossier + HomeoHeals Curator Sticky Note
  // =========================================================================
  const b06 = board({
    code: '06',
    title: 'About Idea 5 — Compact Clinic Dossier + HomeoHeals Curator Note',
    caption: 'Compact single-card band uniting Dr. Sheetal with both the clinic & the daily HomeoHeals digest',
    x: 1660, y: 1660, w: 1440, h: 520, fill: C.sunlit,
    boardId: 'p5-board-06', screenId: 'p5-screen-06',
  }, [
    F({
      abs: [88, 68], width: 1264, height: 384, cornerRadius: 24, fill: C.card,
      stroke: C.navy, strokeWidth: 1.5, effect: shadow(0, 18, 36, '#14213d18'),
    }, [
      H({ abs: [40, 42], width: 1184, gap: 40, alignItems: 'center' }, [
        // Circular portrait cutout
        F({ width: 256, height: 256, cornerRadius: 128, fill: C.sage, stroke: C.ruleStrong, strokeWidth: 1.5 }, [
          IMG('./assets/dr-sheetal-portrait-circle.png', 252, 252, { abs: [2, 2] }),
        ]),
        // Concise middle bio
        V({ width: 510, gap: 12 }, [
          m('MEET YOUR DOCTOR', { s: 11.5, ls: 2, c: C.leaf }),
          d('Dr. Sheetal Jain', { s: 36, ls: -0.6, c: C.navy }),
          u('BHMS (NHMC, Delhi) · MD (NHMC, Lucknow) · 10+ yrs · 3,000+ patients', { s: 13.5, w: 600, c: C.leaf }),
          t('Practising classical, constitutional homoeopathy in North Delhi and online via 1-hour Google Meet consultations — focused on gentle, lasting care.', { s: 17.5, lh: 1.56, c: C.inkSoft, width: 495 }),
          H({ gap: 16, alignItems: 'center', padding: [4, 0] }, [
            pill('Consult Now', C.navy, C.sunlit),
            u('Browse 37 guides →', { s: 14, w: 600, c: C.royal, under: true }),
          ]),
        ]),
        // Right taped yellow sticky-note bridging to HomeoHeals
        F({ width: 320, height: 280 }, [
          V({
            abs: [8, 20], width: 304, height: 246, cornerRadius: 14, padding: [26, 22, 22, 22],
            fill: '#FFF5B8', stroke: '#D4B84A', strokeWidth: 1.5, rot: 1.8, gap: 10,
            effect: shadow(0, 12, 24, '#14213d1a'),
          }, [
            h('Why HomeoHeals?', { s: 30, c: C.navy }),
            t('“Patients ask me every day what is real in homoeopathy news and PubMed research — so we pin the cleanest updates each morning at 6 AM.”', { s: 15.5, lh: 1.5, c: C.inkSoft, width: 258, italic: true }),
            h('— Dr. Sheetal', { s: 24, c: C.penRed }),
          ]),
          R(84, 22, '#9FE3C6CC', { abs: [118, 9], rot: -2, stroke: '#13803A33', sw: 1 }),
        ]),
      ]),
    ]),
  ]);

  // =========================================================================
  // BOARD 07 — 5 Location / Placement Options (Visual Page-Flow Wireframe Map)
  // =========================================================================
  const slotBlock = (label, isAbout = false, isHighlight = false) =>
    H({
      width: 'fill', height: isAbout ? 54 : 34, cornerRadius: 8, padding: [0, 10],
      fill: isAbout ? C.leaf : (isHighlight ? C.warmSun : '#FFFFFF'),
      stroke: isAbout ? C.leaf : C.ruleStrong, strokeWidth: isAbout ? 2 : 1,
      alignItems: 'center', justifyContent: 'space_between',
    }, [
      u(label, { s: isAbout ? 12 : 11, w: isAbout ? 700 : 500, c: isAbout ? '#FFFFFF' : C.inkSoft }),
      isAbout ? m('ABOUT', { s: 10, c: C.mint }) : null,
    ]);

  const locCol = (num, title, tag, blocks, bestFor, recommended = false) =>
    V({
      width: 244, padding: [18, 16, 18, 16], cornerRadius: 18,
      fill: recommended ? '#F2F9F3' : C.card,
      stroke: recommended ? C.leaf : C.ruleStrong,
      strokeWidth: recommended ? 2 : 1.5,
      gap: 12,
    }, [
      H({ justifyContent: 'space_between', alignItems: 'center', width: 'fill' }, [
        m(`OPTION ${num}`, { s: 11.5, c: recommended ? C.leaf : C.muted }),
        recommended
          ? H({ padding: [3, 8], cornerRadius: 999, fill: C.leaf }, [m('TOP PICK', { s: 9.5, c: '#FFFFFF' })])
          : H({ padding: [3, 8], cornerRadius: 999, fill: C.warmSun }, [m(tag, { s: 9.5, c: C.navy })]),
      ]),
      d(title, { s: 18, lh: 1.2, c: C.navy, width: 210 }),
      V({ width: 'fill', gap: 6 }, blocks),
      t(bestFor, { s: 13.5, lh: 1.45, c: C.inkSoft, width: 210 }),
    ]);

  const b07 = board({
    code: '07',
    title: '5 Placement Options — Where Should the About Section Live?',
    caption: 'Comparing exact homepage positions (green block = About Dr. Sheetal)',
    x: 0, y: 2460, w: 1440, h: 660, fill: C.sunlit,
    boardId: 'p5-board-07', screenId: 'p5-screen-07',
  }, [
    V({ abs: [56, 44], width: 1328, gap: 24 }, [
      H({ justifyContent: 'space_between', alignItems: 'baseline', width: 'fill' }, [
        d('5 homepage placement options for About Dr. Sheetal', { s: 32, ls: -0.6, c: C.navy }),
        m('TOP PICK: OPTION 1 (WARM TRUST RIGHT BEFORE FEES)', { s: 12, c: C.leaf }),
      ]),
      H({ gap: 22, width: 'fill', alignItems: 'stretch' }, [
        locCol('1', 'Before Two Ways to Consult', 'CONVERSION', [
          slotBlock('1. Hero + Trust Strip'),
          slotBlock('2. Today on HomeoHeals'),
          slotBlock('★ About Dr. Sheetal', true),
          slotBlock('3. Two Ways to Consult', false, true),
          slotBlock('4. How Consult Works'),
          slotBlock('5. Conditions + Visit'),
        ], 'Patients meet her face & warmth right before seeing fees (₹1,000 / $150). Best conversion lift.', true),

        locCol('2', 'Right Under Hero Trust Strip', 'HUMAN FIRST', [
          slotBlock('1. Hero + Trust Strip'),
          slotBlock('★ About Dr. Sheetal', true),
          slotBlock('2. Today on HomeoHeals'),
          slotBlock('3. Two Ways to Consult', false, true),
          slotBlock('4. How Consult Works'),
          slotBlock('5. Conditions + Visit'),
        ], 'Immediately puts a human face behind the 10+ yrs & 3,000+ numbers on first scroll.'),

        locCol('3', 'After Consultation Steps', 'PROCESS BRIDGE', [
          slotBlock('1. Hero + Trust Strip'),
          slotBlock('2. Today on HomeoHeals'),
          slotBlock('3. Two Ways to Consult', false, true),
          slotBlock('4. How Consult Works'),
          slotBlock('★ About Dr. Sheetal', true),
          slotBlock('5. Conditions + Visit'),
        ], 'Answers “Who will I spend 60–90 minutes with?” right after explaining the 4 steps.'),

        locCol('4', 'Pre-Footer Trust Anchor', 'STORY CLOSE', [
          slotBlock('1. Hero + Trust Strip'),
          slotBlock('2. HomeoHeals + Consult'),
          slotBlock('3. How Consult Works'),
          slotBlock('4. Conditions Carousel'),
          slotBlock('★ About Dr. Sheetal', true),
          slotBlock('5. Visit North Delhi'),
        ], 'Pairs naturally with the North Delhi visit & pouring-globule closing crest (and future video band).'),

        locCol('5', 'Hero Polaroid + Full Bio', 'HYBRID SPLIT', [
          slotBlock('1. Hero (Portrait Polaroid)', true),
          slotBlock('2. Today on HomeoHeals'),
          slotBlock('3. Two Ways + 4 Steps', false, true),
          slotBlock('4. Conditions Carousel'),
          slotBlock('5. Visit + /about.html'),
          slotBlock('   (+ Own Words Videos)'),
        ], 'Puts Dr. Sheetal above the fold immediately while keeping homepage super lean; full bio + videos on About.'),
      ]),
    ]),
  ]);

  return {
    doc: doc({
      fileToken: 'hd-prop-05-about-video',
      pageId: 'page-p5',
      pageName: 'About & Video Proposals',
      variables: {
        sunlit: color(C.sunlit),
        navy: color(C.navy),
        leaf: color(C.leaf),
        'font-display': str(disp),
        'font-body': str(body),
      },
      boards: [b01, b02, b03, b04, b05, b06, b07],
    }),
    renders: ['p5-board-01', 'p5-board-02', 'p5-board-03', 'p5-board-04', 'p5-board-05', 'p5-board-06', 'p5-board-07'],
  };
}
