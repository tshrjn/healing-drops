// 5 Recommended Spots for the Proposal 1 Arched Pouring-Globule Diagram inside Proposal 3 (Living Sketchbook).
// Reflects latest clinic details: North Delhi, Sunday closed, 2 ways to consult (In-person & Online 60-min).
import { makeKit, CONDITIONS, GUIDES } from './lib.mjs';

export function build() {
  const k = makeKit('p');
  const { F, V, H, T, I, R, E, P, IMG, shadow, board, color, str, doc } = k;

  const C = {
    sunlit: '#FFF9EE',
    warmSun: '#FDEFD6',
    card: '#FFFDF8',
    navy: '#14213D',
    inkSoft: '#3D485E',
    muted: '#5D6A7E',
    rule: '#E6DAC4',
    ruleStrong: '#D4C4A8',
    royal: '#193E8A',
    leaf: '#13803A',
    leafTint: '#E3F0E2',
    coral: '#F26450',
    mint: '#7CC4A8',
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

  // Scalable Arched Pouring-Globule Diagram (from Proposal 1)
  function pouringArch(w = 380, hgt = 410, opts = {}) {
    const sx = w / 560;
    const sy = hgt / 640;
    const sc = Math.min(sx, sy);
    const bottleW = Math.round(300 * sc);
    const bottleH = Math.round(295 * sc);
    const cx = Math.round(w / 2 + 86 * sx);
    const baseY = Math.round(396 * sy);
    const rippleY = Math.round(hgt - 52 * sy);
    const rBot = opts.bottomRadius ?? Math.round(24 * sc);

    return F({
      name: 'arched pouring-globule diagram',
      width: w,
      height: hgt,
      cornerRadius: [Math.round(w / 2), Math.round(w / 2), rBot, rBot],
      clip: true,
      fill: opts.fill || {
        type: 'gradient',
        gradientType: 'linear',
        rotation: 180,
        colors: [
          { color: '#E3ECD6', position: 0 },
          { color: '#F3EFDF', position: 0.62 },
          { color: '#E9E1C8', position: 1 },
        ],
      },
      stroke: opts.stroke,
      strokeWidth: opts.stroke ? 1.5 : undefined,
      abs: opts.abs,
    }, [
      R(Math.round(120 * sc), Math.round(900 * sy), '#FFFFFF55', { abs: [Math.round(130 * sx), Math.round(-160 * sy)], rot: -28 }),
      R(Math.round(46 * sc), Math.round(900 * sy), '#FFFFFF40', { abs: [Math.round(300 * sx), Math.round(-160 * sy)], rot: -28 }),
      IMG('./assets/logo-mark.png', bottleW, bottleH, {
        abs: [Math.round((w - bottleW) / 2 - 18 * sx), Math.round(96 * sy)],
        name: 'bottle emblem, pouring',
      }),
      ...[[0, 14, 1], [34, 12, 0.85], [70, 10, 0.65], [108, 9, 0.45], [148, 8, 0.28]].map(([dy, sz, op]) => {
        const s = Math.max(4, Math.round(sz * sc));
        return E(s, s, C.leaf, { abs: [cx - Math.round(s / 2), Math.round(baseY + dy * sy)], op });
      }),
      E(Math.round(380 * sx), Math.round(64 * sy), '#16893C14', { abs: [cx - Math.round(190 * sx), Math.round(hgt - 84 * sy)] }),
      ...[[260, 46, 0.9], [200, 34, 0.7], [140, 24, 0.55], [80, 14, 0.4]].map(([ew, eh, op]) => {
        const rw = Math.round(ew * sx);
        const rh = Math.round(eh * sy);
        return E(rw, rh, null, { abs: [cx - Math.round(rw / 2), rippleY - Math.round(rh / 2)], stroke: C.leaf, sw: Math.max(1, 1.4 * sc), op });
      }),
    ]);
  }

  const consultPill = (label = 'Consult Now', bg = C.navy, fg = C.sunlit) =>
    H({ name: label, height: 46, padding: [0, 22], cornerRadius: 23, fill: bg, alignItems: 'center', gap: 9 }, [
      I('message-circle', 16, fg),
      u(label, { s: 14, w: 600, c: fg }),
    ]);

  const navHeader = (active = 'Home') =>
    H({
      name: 'Proposal 3 Header',
      width: 1440,
      height: 82,
      padding: [0, 64],
      alignItems: 'center',
      justifyContent: 'space_between',
      stroke: C.rule,
      strokeWidth: { bottom: 1 },
    }, [
      H({ gap: 11, alignItems: 'center' }, [
        IMG('./assets/logo-mark.png', 40, 39),
        IMG('./assets/logo-wordmark.png', 180, 23),
      ]),
      H({ gap: 28, alignItems: 'center' }, [
        ...['Home', 'Treatments', 'News', 'Research', 'Contact'].map((x) =>
          V({ gap: 4, alignItems: 'center' }, [
            t(x, { s: 16, w: x === active ? 600 : 400, c: x === active ? C.navy : C.inkSoft }),
            x === active
              ? P('M2 5 Q15 1 30 4.5 T58 4', 44, 6, { vb: '0 0 60 8', stroke: C.coral, sw: 2.2 })
              : R(44, 6, '#00000000'),
          ])
        ),
        consultPill('Consult Now'),
      ]),
    ]);

  function gridLines(w, hgt, step = 28) {
    const out = [];
    for (let x = step; x < w; x += step) out.push(R(1, hgt, C.gridLine, { abs: [x, 0], op: 0.55 }));
    for (let y = step; y < hgt; y += step) out.push(R(w, 1, C.gridLine, { abs: [0, y], op: 0.55 }));
    return out;
  }

  // =========================================================================
  // BOARD 01 — SPOT 1: CLOSING FOOTER & VISIT BAND (USER'S PICK)
  // =========================================================================
  function board01() {
    const days = [
      ['Monday', '10:00–13:00   17:00–20:00', false],
      ['Tuesday', '10:00–13:00   17:00–20:00', false],
      ['Wednesday', '10:00–13:00   17:00–20:00', false],
      ['Thursday', '10:00–13:00   17:00–20:00', false],
      ['Friday', '10:00–13:00   17:00–20:00', false],
      ['Saturday', '10:00–13:00   17:00–20:00', false],
      ['Sunday', 'Closed', true],
    ];

    return V({ width: 1440, height: 890, fill: C.sunlit }, [
      // Bottom peek of preceding section
      H({ width: 1440, height: 120, padding: [0, 64], alignItems: 'center', justifyContent: 'space_between', stroke: C.rule, strokeWidth: { bottom: 1 } }, [
        V({ gap: 4 }, [
          d('Conditions we care for', { s: 26 }),
          t('37 illustrated guides across chronic, skin & hair, mind & sleep, and respiratory care.', { s: 16, c: C.inkSoft }),
        ]),
        u('Open all 37 condition guides', { s: 14, w: 600, c: C.royal, under: true }),
      ]),

      // Warm-sun Closing Visit Band + Pouring Arch Footer Crest
      H({
        name: 'Closing Visit Band + Pouring Arch Footer Crest',
        width: 1440,
        height: 700,
        fill: C.warmSun,
        padding: [48, 64, 42, 64],
        gap: 72,
        alignItems: 'center',
        justifyContent: 'space_between',
      }, [
        // Left column (640px): North Delhi visit details + Hours card
        V({ width: 640, gap: 20 }, [
          d('Visit in North Delhi, or meet online', { s: 44, lh: 1.08, width: 620 }),
          t('Every consultation begins with unhurried listening. Request a slot for an in-person visit in North Delhi or a 60-minute online video call.', { s: 17.5, lh: 1.54, c: C.inkSoft, width: 580 }),

          // Hours card (Mon-Sat open, Sunday closed!)
          V({ width: 580, fill: C.card, cornerRadius: 16, stroke: C.navy, strokeWidth: 1.5, clip: true }, [
            H({ width: 580, height: 42, fill: C.navy, padding: [0, 20], alignItems: 'center', justifyContent: 'space_between' }, [
              m('Healing Drops — North Delhi', { c: C.sunlit, s: 12.5 }),
              m('Mon–Sat open · Sun closed', { c: '#B7E6C4', s: 12 }),
            ]),
            V({ width: 580, padding: [10, 20, 14, 20], gap: 4 }, days.map(([day, hrs, closed]) =>
              H({ width: 540, justifyContent: 'space_between', padding: [5, 0], stroke: C.rule, strokeWidth: { bottom: day === 'Sunday' ? 0 : 1 } }, [
                m(day, { s: 13, c: closed ? C.penRed : C.navy, w: closed ? 600 : 400 }),
                m(hrs, { s: 13, c: closed ? C.penRed : C.inkSoft, w: closed ? 600 : 400 }),
              ])
            )),
          ]),

          V({ gap: 3 }, [
            m('Clinic address (North Delhi)', { s: 11.5, c: C.muted }),
            t('BK 1/2, Basement, Shalimar Bagh, New Delhi – 110088', { s: 16, c: C.navy }),
          ]),
        ]),

        // Right column (580px): Pouring-Globule Arch Crest anchoring the closing sign-off
        V({ width: 580, alignItems: 'center', gap: 18 }, [
          pouringArch(390, 420, { stroke: C.ruleStrong }),
          H({ gap: 18, alignItems: 'center' }, [
            h('Shake well. Heal gently.', { s: 34, c: C.navy }),
            consultPill('Consult Now', C.leaf, '#FFFFFF'),
          ]),
          m('+91 92054 29871  /  +91 76783 99005  ·  mail@drsheetaljain.com', { s: 12.5, c: C.muted }),
        ]),
      ]),

      // Grounded Footer Bar
      H({ width: 1440, height: 70, fill: C.warmSun, padding: [0, 64], alignItems: 'center', justifyContent: 'space_between', stroke: C.ruleStrong, strokeWidth: { top: 1 } }, [
        u('© Healing Drops Homoeopathic Clinic — Dr. Sheetal Jain, North Delhi', { s: 13.5, c: C.muted }),
        H({ gap: 24 }, ['Treatments', 'News', 'Research', 'Consult Now'].map((x) => u(x, { s: 13.5, w: 600, c: C.inkSoft }))),
      ]),
    ]);
  }

  // =========================================================================
  // BOARD 02 — SPOT 2: INSIDE THE HERO TAPED POLAROID
  // =========================================================================
  function board02() {
    return V({ width: 1440, height: 920, fill: C.sunlit }, [
      navHeader('Home'),
      F({ width: 1440, height: 618, clip: true, fill: C.sunlit }, [
        R(220, 960, '#FDEFD6', { abs: [800, -140], rot: 18, op: 0.85 }),
        R(320, 960, '#FDEFD6', { abs: [1080, -140], rot: 18, op: 0.65 }),

        // Left hero copy
        V({ abs: [64, 68], width: 640, gap: 20 }, [
          t('Dr. Sheetal Jain — BHMS (NHMC, Delhi), MD (NHMC, Lucknow)', { s: 16.5, c: C.inkSoft }),
          d('Gentle care for your family’s health.', { s: 66, lh: 1.04, ls: -1.4, width: 620 }),
          t('Personalised, holistic homoeopathic treatment for acute and chronic concerns, in person in North Delhi and through unhurried 60-minute online video consultations.', { s: 19, lh: 1.56, c: C.inkSoft, width: 550 }),
          H({ gap: 22, alignItems: 'center', padding: [10, 0, 0, 0] }, [
            consultPill('Consult Now'),
            u('See consultation options', { s: 15, w: 600, c: C.royal, under: true }),
            u('Browse 37 conditions', { s: 15, w: 600, c: C.royal, under: true }),
          ]),
        ]),

        // Right: Taped Polaroid housing the Arched Pouring-Globule Scene!
        F({ abs: [844, 40], width: 430, height: 520 }, [
          V({
            abs: [16, 16],
            width: 386,
            height: 454,
            fill: '#FFFFFF',
            cornerRadius: 6,
            stroke: '#E2D8C4',
            strokeWidth: 1,
            padding: [20, 20, 18, 20],
            gap: 12,
            alignItems: 'center',
            rot: 1.8,
            effect: shadow(0, 18, 36, '#14213D22'),
          }, [
            pouringArch(344, 344, { bottomRadius: 12 }),
            V({ alignItems: 'center', gap: 2 }, [
              h('open 10–1 and 5–8', { s: 30, c: C.navy }),
              m('North Delhi & online video', { s: 12, c: C.muted }),
            ]),
          ]),
          R(106, 28, '#FFE872CC', { abs: [154, 2], rot: -1.5, r: 2 }),
          h('closed Sundays!', { abs: [224, 476], s: 28, c: C.penRed, rot: -4 }),
        ]),
      ]),

      // Torn-paper transition peek into Today on HomeoHeals
      F({ width: 1440, height: 220, fill: '#FFFFFF', clip: true, stroke: C.gridLine, strokeWidth: { top: 1 } }, [
        ...gridLines(1440, 220, 26),
        V({ abs: [64, 30], width: 1200, gap: 10 }, [
          F({ width: 320, height: 48 }, [
            R(310, 20, C.hl, { abs: [0, 26], r: 6 }),
            h('Today on HomeoHeals', { abs: [6, 0], s: 44, c: C.navy }),
          ]),
          t('Why Spot 2 works: keeps Proposal 3’s taped polaroid warmth + closed Sundays! margin note while upgrading the photo window to the iconic pouring-globule animation.', { s: 16.5, c: C.inkSoft, width: 960 }),
        ]),
      ]),
    ]);
  }

  // =========================================================================
  // BOARD 03 — SPOT 3: ANCHORING "HOW A CONSULTATION WORKS" ((01)-(04))
  // =========================================================================
  function board03() {
    const steps = [
      ['(01)', 'Send a short note', 'Share your concern, age, and whether you prefer an in-person visit in North Delhi or a 60-minute online video call.'],
      ['(02)', 'Unhurried 60-min case-taking', 'Dr. Sheetal Jain listens closely to symptoms, triggers, medical history, and daily rhythm before choosing any remedy.'],
      ['(03)', 'Your individualised remedy plan', 'Receive a constitutional homoeopathic prescription tailored to root causes — gentle, non-habit-forming, and clear.'],
      ['(04)', 'Gentle ongoing follow-up', 'Check in steadily as your symptoms shift, adjusting remedies calmly at your pace — in person or on WhatsApp.'],
    ];

    return V({ width: 1440, height: 840, fill: C.sunlit, padding: [52, 64], gap: 34 }, [
      H({ width: 1312, alignItems: 'end', justifyContent: 'space_between', padding: [0, 0, 20, 0], stroke: C.ruleStrong, strokeWidth: { bottom: 1 } }, [
        V({ gap: 6 }, [
          d('How a consultation works', { s: 46, lh: 1.06 }),
          t('The same unhurried process whether we meet in person in North Delhi or on a 60-minute video call.', { s: 18, c: C.inkSoft }),
        ]),
        consultPill('Consult Now'),
      ]),

      H({ width: 1312, gap: 56, alignItems: 'center' }, [
        V({ width: 410, alignItems: 'center', gap: 14 }, [
          pouringArch(396, 456, { stroke: C.rule }),
          h('unhurried, drop by drop', { s: 30, c: C.leaf }),
          m('Loop plays only while section is in view', { s: 12, c: C.muted }),
        ]),

        V({ width: 846, gap: 18 }, steps.map(([num, title, desc], idx) =>
          H({ width: 846, gap: 20, padding: [18, 22], fill: C.card, cornerRadius: 16, stroke: C.rule, strokeWidth: 1.2, alignItems: 'center' }, [
            V({ width: 64, alignItems: 'center', gap: 6 }, [
              d(num, { s: 26, c: C.leaf }),
              idx < 3 ? E(7, 7, C.leaf, { op: 0.55 }) : R(1, 1, '#00000000'),
            ]),
            V({ width: 710, gap: 4 }, [
              d(title, { s: 22, c: C.navy }),
              t(desc, { s: 16.5, lh: 1.48, c: C.inkSoft, width: 700 }),
            ]),
          ])
        )),
      ]),

      H({ width: 1312, padding: [14, 20], fill: C.warmSun, cornerRadius: 12, alignItems: 'center', justifyContent: 'space_between' }, [
        t('Why Spot 3 works: keeps the hero 100% faithful to Proposal 3’s polaroid, then brings in the pouring-globule diagram mid-page right where trust is built.', { s: 15.5, c: C.inkSoft, width: 1060 }),
        m('Mid-page anchor', { s: 12.5, c: C.leaf, w: 600 }),
      ]),
    ]);
  }

  // =========================================================================
  // BOARD 04 — SPOT 4: TREATMENTS 3D-FLIPPED READING MODAL (LEFT PANEL CREST)
  // =========================================================================
  function board04() {
    const sample = CONDITIONS.slice(0, 12);
    return F({ width: 1440, height: 920, fill: C.sunlit, clip: true }, [
      // Dimmed Treatments page background
      V({ abs: [0, 0], width: 1440, height: 920, fill: C.sunlit }, [
        navHeader('Treatments'),
        V({ width: 1440, padding: [32, 64], gap: 18 }, [
          d('Know more about conditions and care', { s: 44 }),
          H({ gap: 16, width: 1312 }, sample.slice(0, 6).map((c) =>
            V({ width: 205, height: 158, fill: C.card, cornerRadius: 16, stroke: C.rule, strokeWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }, [
              IMG(c.img, 58, 58),
              u(c.name, { s: 13.5, w: 600, c: C.navy }),
            ])
          )),
          H({ gap: 16, width: 1312 }, sample.slice(6, 12).map((c) =>
            V({ width: 205, height: 158, fill: C.card, cornerRadius: 16, stroke: C.rule, strokeWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }, [
              IMG(c.img, 58, 58),
              u(c.name, { s: 13.5, w: 600, c: C.navy }),
            ])
          )),
        ]),
      ]),

      // Soft dimmed backdrop
      R(1440, 920, '#14213D8C', { abs: [0, 0] }),

      // 3D-Flipped Treatment Reading Dialog with Pouring Arch Crest on Left Panel
      H({
        abs: [240, 108],
        width: 960,
        height: 676,
        fill: C.card,
        cornerRadius: 24,
        clip: true,
        effect: shadow(0, 28, 60, '#0B132455'),
      }, [
        // Left panel (350px): Arched Pouring-Globule Backdrop + Condition Card
        F({ width: 350, height: 676, fill: '#EDF4E8', clip: true }, [
          pouringArch(310, 360, { abs: [20, 34], bottomRadius: 18 }),
          H({ abs: [28, 430], width: 294, padding: [16, 18], fill: '#FFFFFFF0', cornerRadius: 16, stroke: C.rule, strokeWidth: 1, gap: 14, alignItems: 'center' }, [
            IMG('../assets/treatments/asthma-300x300.png', 62, 62),
            V({ gap: 3 }, [
              m('No. 05 of 37', { s: 12, c: C.leaf, w: 600 }),
              d('Asthma', { s: 22, c: C.navy }),
              u('Respiratory & immunity', { s: 12.5, c: C.muted }),
            ]),
          ]),
          m('Healing Drops · Care Guide', { abs: [78, 622], s: 12, c: C.muted }),
        ]),

        // Right panel (610px): Guide Copy + Consult Now
        V({ width: 610, height: 676, padding: [32, 40, 28, 40], gap: 18 }, [
          H({ width: 530, justifyContent: 'space_between', alignItems: 'center' }, [
            m('Homoeopathic care guide', { s: 12.5, c: C.muted }),
            H({ gap: 8 }, [
              H({ width: 34, height: 34, cornerRadius: 17, stroke: C.ruleStrong, strokeWidth: 1, alignItems: 'center', justifyContent: 'center' }, [I('chevron-left', 16, C.navy)]),
              H({ width: 34, height: 34, cornerRadius: 17, stroke: C.ruleStrong, strokeWidth: 1, alignItems: 'center', justifyContent: 'center' }, [I('chevron-right', 16, C.navy)]),
              H({ width: 34, height: 34, cornerRadius: 17, fill: C.warmSun, alignItems: 'center', justifyContent: 'center' }, [I('x', 16, C.navy)]),
            ]),
          ]),
          d('Asthma', { s: 44, lh: 1.05 }),
          V({ width: 530, gap: 6 }, [
            u('What it is', { s: 14, w: 600, c: C.leaf }),
            t(GUIDES.asthma.about, { s: 17.5, lh: 1.56, c: C.inkSoft, width: 520 }),
          ]),
          V({ width: 530, gap: 6, padding: [14, 18], fill: C.sunlit, cornerRadius: 14, stroke: C.rule, strokeWidth: 1 }, [
            u('Common symptoms', { s: 14, w: 600, c: C.leaf }),
            t(GUIDES.asthma.symptoms, { s: 16.5, lh: 1.5, c: C.inkSoft, width: 490 }),
          ]),
          V({ width: 530, gap: 6 }, [
            u('At your first consultation', { s: 14, w: 600, c: C.leaf }),
            t('Dr. Sheetal Jain maps triggers, past history, and constitution over an unhurried session in North Delhi or on a 60-minute video call.', { s: 16.5, lh: 1.5, c: C.inkSoft, width: 520 }),
          ]),
          H({ width: 530, padding: [16, 0, 0, 0], stroke: C.rule, strokeWidth: { top: 1 }, alignItems: 'center', justifyContent: 'space_between' }, [
            consultPill('Consult Now', C.leaf, '#FFFFFF'),
            u('Pre-fills “Asthma” in your note', { s: 13.5, c: C.muted }),
          ]),
        ]),
      ]),

      H({ abs: [240, 816], width: 960, padding: [13, 20], fill: '#FFFDF8F5', cornerRadius: 12, alignItems: 'center', justifyContent: 'space_between' }, [
        u('Why Spot 4 works: makes every flipped Treatment modal feel unmistakably Healing Drops without crowding the 37-card grid.', { s: 13.5, c: C.navy }),
        m('Treatments modal', { s: 12, c: C.leaf, w: 600 }),
      ]),
    ]);
  }

  // =========================================================================
  // BOARD 05 — SPOT 5: CONCIERGE THANK-YOU CONFIRMATION + @HOMHEALS COVER
  // =========================================================================
  function board05() {
    return V({ width: 1440, height: 860, fill: C.warmSun, padding: [46, 64], gap: 28 }, [
      H({ width: 1312, justifyContent: 'space_between', alignItems: 'end' }, [
        V({ gap: 6 }, [
          d('Spot 5: Emotional post-submit confirmation & @HomHeals cover', { s: 36, lh: 1.1 }),
          t('Two high-attention micro-moments where the pouring-globule diagram creates instant warmth and brand recall.', { s: 17.5, c: C.inkSoft }),
        ]),
        m('Concierge + Social', { s: 12.5, c: C.royal, w: 600 }),
      ]),

      H({ width: 1312, gap: 64, alignItems: 'center', justifyContent: 'center' }, [
        // 5A: Floating Concierge Thank-You State
        V({ width: 420, gap: 14, alignItems: 'center' }, [
          V({
            name: 'Concierge Thank-You State',
            width: 416,
            height: 615,
            fill: C.card,
            cornerRadius: 24,
            stroke: C.ruleStrong,
            strokeWidth: 1.5,
            clip: true,
            effect: shadow(0, 24, 48, '#14213D2E'),
          }, [
            H({ width: 416, height: 74, fill: C.navy, padding: [0, 20], alignItems: 'center', justifyContent: 'space_between' }, [
              H({ gap: 12, alignItems: 'center' }, [
                H({ width: 42, height: 42, cornerRadius: 12, fill: C.card, alignItems: 'center', justifyContent: 'center' }, [
                  IMG('./assets/logo-mark.png', 28, 28),
                ]),
                V({ gap: 2 }, [
                  d('Healing Drops', { s: 18, c: '#FFFFFF' }),
                  u('Dr. Sheetal Jain — North Delhi & Online', { s: 11.5, c: '#CBD5E1' }),
                ]),
              ]),
              I('x', 18, '#FFFFFF'),
            ]),
            V({ width: 416, height: 503, padding: [22, 28], alignItems: 'center', gap: 14 }, [
              pouringArch(190, 206, { bottomRadius: 16, stroke: C.rule }),
              d('Thank you for reaching out.', { s: 24, align: 'center' }),
              t('Your consultation note is ready for Dr. Sheetal Jain’s clinic. We’ll reply gently during clinic hours (Mon–Sat, 10–1 & 5–8).', { s: 15, lh: 1.5, c: C.inkSoft, align: 'center', width: 344 }),
              V({ width: 360, gap: 10, padding: [4, 0, 0, 0] }, [
                H({ width: 360, height: 44, cornerRadius: 22, fill: C.leaf, alignItems: 'center', justifyContent: 'center', gap: 8 }, [
                  I('message-circle', 16, '#FFFFFF'),
                  u('Send this note on WhatsApp', { s: 14, w: 600, c: '#FFFFFF' }),
                ]),
                H({ width: 360, height: 40, cornerRadius: 20, stroke: C.ruleStrong, strokeWidth: 1.2, alignItems: 'center', justifyContent: 'center' }, [
                  u('Copy message details', { s: 13.5, w: 600, c: C.navy }),
                ]),
              ]),
            ]),
            H({ width: 416, height: 38, fill: C.sunlit, alignItems: 'center', justifyContent: 'center', stroke: C.rule, strokeWidth: { top: 1 } }, [
              u('Clinic hours: 10 AM – 1 PM & 5 PM – 8 PM IST · Sunday Closed', { s: 11.5, c: C.muted }),
            ]),
          ]),
          u('5A · Floating Concierge confirmation (replaces plain checkmark)', { s: 13.5, w: 600, c: C.inkSoft }),
        ]),

        // 5B: @HomHeals Instagram 1080x1350 Carousel Cover
        V({ width: 492, gap: 14, alignItems: 'center' }, [
          F({
            name: '@HomHeals Carousel Cover (4:5)',
            width: 492,
            height: 615,
            fill: '#FFFFFF',
            cornerRadius: 16,
            stroke: C.ruleStrong,
            strokeWidth: 1.5,
            clip: true,
            effect: shadow(0, 24, 48, '#14213D22'),
          }, [
            ...gridLines(492, 615, 24),
            H({ abs: [34, 30], gap: 10, alignItems: 'center' }, [
              IMG('./assets/logo-mark.png', 28, 28),
              m('@HomHeals · Weekly Digest', { s: 13, c: C.royal, w: 600 }),
            ]),
            V({ abs: [34, 82], gap: 4 }, [
              h('This week in', { s: 44, c: C.navy }),
              F({ width: 320, height: 50 }, [
                R(284, 22, C.hl, { abs: [0, 24], r: 6 }),
                h('homoeopathy', { abs: [4, -4], s: 52, c: C.navy }),
              ]),
            ]),
            pouringArch(258, 284, { abs: [117, 210], bottomRadius: 18, stroke: C.rule }),
            H({ abs: [34, 520], width: 424, justifyContent: 'space_between', alignItems: 'center', padding: [14, 0, 0, 0], stroke: C.rule, strokeWidth: { top: 1 } }, [
              V({ gap: 2 }, [
                u('Powered by Healing Drops', { s: 13, w: 600, c: C.navy }),
                u('Dr. Sheetal Jain · North Delhi & Online', { s: 12, c: C.muted }),
              ]),
              h('swipe →', { s: 28, c: C.penRed }),
            ]),
          ]),
          u('5B · @HomHeals weekly Instagram carousel cover (1080 × 1350)', { s: 13.5, w: 600, c: C.inkSoft }),
        ]),
      ]),
    ]);
  }

  const gap = 140;
  const boards = [
    board(
      { code: '01', title: 'Spot 1 · Closing Footer & Visit Band (Your Pick)', caption: 'North Delhi hours (Sunday closed) beside the arched pouring-globule crest', x: 0, y: 0, w: 1440, h: 890, fill: C.sunlit, boardId: 'p04-board-01', screenId: 'p04-scr-01' },
      [board01()],
      { chip: C.leaf }
    ),
    board(
      { code: '02', title: 'Spot 2 · Inside the Hero Taped Polaroid', caption: 'Proposal 3 taped polaroid + closed Sundays! note framing the Proposal 1 pouring arch', x: 1620 + gap, y: 0, w: 1440, h: 920, fill: C.sunlit, boardId: 'p04-board-02', screenId: 'p04-scr-02' },
      [board02()],
      { chip: C.coral }
    ),
    board(
      { code: '03', title: 'Spot 3 · How a Consultation Works — Drop Timeline', caption: 'Arched pouring diagram anchoring the (01)–(04) consultation steps mid-page', x: (1620 + gap) * 2, y: 0, w: 1440, h: 840, fill: C.sunlit, boardId: 'p04-board-03', screenId: 'p04-scr-03' },
      [board03()],
      { chip: C.royal }
    ),
    board(
      { code: '04', title: 'Spot 4 · Treatments 3D-Flipped Reading Modal', caption: 'Soft arched pouring-globule backdrop on the left column of every flipped condition guide', x: 0, y: 1120, w: 1440, h: 920, fill: C.sunlit, boardId: 'p04-board-04', screenId: 'p04-scr-04' },
      [board04()],
      { chip: C.navy }
    ),
    board(
      { code: '05', title: 'Spot 5 · Concierge Confirmation & @HomHeals Cover', caption: 'Emotional post-submit thank-you seal + weekly 1080×1350 Instagram carousel cover', x: 1620 + gap, y: 1120, w: 1440, h: 860, fill: C.warmSun, boardId: 'p04-board-05', screenId: 'p04-scr-05' },
      [board05()],
      { chip: C.penRed }
    ),
  ];

  const variables = {
    'sunlit': color(C.sunlit), 'warm-sun': color(C.warmSun), 'card': color(C.card),
    'ink': color(C.navy), 'leaf': color(C.leaf), 'royal': color(C.royal),
    'coral': color(C.coral), 'hl': color(C.hl), 'pen-red': color(C.penRed),
    'font-display': str(disp), 'font-body': str(body), 'font-hand': str(hand), 'font-mono': str(mono),
  };

  return {
    doc: doc({
      fileToken: '4f7c9b12-8a4e-4d30-9e5a-6b1d2e3f0404',
      pageId: 'p04-page',
      pageName: '04 — 5 Spots for the Pouring-Globule Diagram (in Proposal 3)',
      variables,
      boards,
    }),
    renders: ['p04-board-01', 'p04-board-02', 'p04-board-03', 'p04-board-04', 'p04-board-05'],
  };
}
