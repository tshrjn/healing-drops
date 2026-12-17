// Proposal 01 — Apothecary Daylight
// Hallmark garden + dose, vaishaliayurveda journey, arc.art viewport-gated loop.
import { makeKit, CLINIC, CONDITIONS, GUIDES } from './lib.mjs';

export function build() {
  const k = makeKit('a');
  const { F, V, H, T, I, R, E, P, IMG, shadow, board, color, str, doc } = k;

  // ---------- tokens ----------
  const C = {
    paper: '#F5F1E4', paper2: '#EDE7D4', card: '#FBF9F1', ink: '#0E2416', ink2: '#3A4A3F', muted: '#5E6B60',
    line: '#D9D2BC', leaf: '#13803A', brand: '#168A3C', leafDeep: '#0F6B2D', leafTint: '#DCEBD3', royal: '#193E8A', navy: '#14213D',
    glass: '#E6EEDC', amber: '#B88A2E',
  };
  const disp = 'Vollkorn', body = 'Hanken Grotesk', mono = 'DM Mono';
  const t = (s, o = {}) => T(s, { f: body, c: C.ink, ...o });
  const d = (s, o = {}) => T(s, { f: disp, c: C.ink, w: 600, ...o });
  const m = (s, o = {}) => T(s, { f: mono, c: C.ink2, s: 13, ...o });

  // ---------- shared pieces ----------
  const consultBtn = (o = {}) => H({ name: 'Consult Now', height: o.h || 52, padding: [0, o.px || 26], cornerRadius: 26, fill: C.leaf,
    alignItems: 'center', gap: 10, effect: shadow(0, 1, 0, '#0F6B2D') }, [
    I('message-circle', o.icon || 18, '#FFFFFF'),
    t('Consult Now', { s: o.s || 17, w: 600, c: '#FFFFFF' }),
  ]);

  const logo = (scale = 1) => H({ name: 'logo: mark + wordmark (2 elements)', gap: 14 * scale, alignItems: 'center' }, [
    IMG('./assets/logo-mark.png', 46 * scale, 45 * scale, { name: 'logo-mark (bottle)' }),
    IMG('./assets/logo-wordmark.png', 206 * scale, 27 * scale, { name: 'logo-wordmark' }),
  ]);

  const header = (active = 'Home') => V({ name: 'header', width: 'fill_container' }, [
    H({ name: 'announcement', width: 'fill_container', height: 40, fill: C.ink, padding: [0, 64], alignItems: 'center', justifyContent: 'space_between' }, [
      t('In-clinic in Shalimar Bagh, New Delhi, and online consultations across India and abroad', { s: 14, c: '#E6EDE2' }),
      t('Tuesday closed', { s: 14, c: '#A9BBA9' }),
    ]),
    H({ name: 'nav', width: 'fill_container', height: 92, padding: [0, 64], alignItems: 'center', justifyContent: 'space_between',
      stroke: C.line, strokeWidth: { bottom: 1 } }, [
      logo(1),
      H({ gap: 36, alignItems: 'center' }, ['Home', 'Treatments', 'News', 'Research', 'Contact'].map((x) =>
        V({ gap: 6, alignItems: 'center' }, [
          t(x, { s: 16, w: x === active ? 600 : 400, c: x === active ? C.ink : C.ink2 }),
          R(x === active ? 18 : 0, 2, C.leaf, { r: 1 }),
        ]))),
      consultBtn({ h: 46, s: 16, px: 22 }),
    ]),
  ]);

  // Kinetic centrepiece: the logo's own globules pour into a ripple pool (looped, viewport-gated).
  const kinetic = (w = 560, h = 640) => F({ name: 'kinetic centrepiece (ARC loop)', width: w, height: h }, [
    F({ name: 'arch window', abs: [0, 0], width: w, height: h, cornerRadius: [w / 2, w / 2, 28, 28], clip: true,
      fill: { type: 'gradient', gradientType: 'linear', rotation: 180, colors: [{ color: '#E3ECD6', position: 0 }, { color: '#F3EFDF', position: 0.62 }, { color: '#E9E1C8', position: 1 }] } }, [
      // window light drifting (dose signature): two soft diagonal light bands
      R(120, 900, '#FFFFFF55', { abs: [130, -160], rot: -28 }),
      R(46, 900, '#FFFFFF40', { abs: [300, -160], rot: -28 }),
      IMG('./assets/logo-mark.png', 300, 295, { abs: [(w - 300) / 2 - 18, 100], name: 'bottle emblem, tilted pour' }),
      // falling globules: one motion trail rendered as a ghosted sequence
      ...[[0, 14, 1], [34, 12, 0.85], [70, 10, 0.65], [108, 9, 0.45], [148, 8, 0.28]].map(([dy, s, op]) =>
        E(s, s, C.leaf, { abs: [w / 2 + 86 - s / 2, 396 + dy], op })),
      // ripple pool
      ...[[260, 46, 0.9], [200, 34, 0.7], [140, 24, 0.55], [80, 14, 0.4]].map(([ew, eh, op]) =>
        E(ew, eh, null, { abs: [w / 2 + 86 - ew / 2, h - 52 - eh / 2], stroke: C.leaf, sw: 1.5, op })),
      E(380, 64, '#16893C14', { abs: [w / 2 + 86 - 190, h - 84] }),
    ]),
  ]);

  const motionSpec = (items) => V({ name: 'motion spec', gap: 8, padding: [14, 16], cornerRadius: 10, fill: '#FFFFFFB3', stroke: C.line, strokeWidth: 1 }, [
    m('Motion spec', { c: C.leafDeep, w: 500 }),
    ...items.map((x) => m(x, { s: 12.5, c: C.ink2 })),
  ]);

  // ======================= BOARD 01 — Desktop homepage =======================
  function board01() {
    const hero = H({ name: 'hero', width: 'fill_container', height: 612, padding: [36, 64, 0, 64], gap: 40 }, [
      V({ name: 'hero copy', width: 'fill_container', gap: 24, padding: [22, 0, 0, 0] }, [
        H({ gap: 10, alignItems: 'center' }, [
          IMG('./assets/logo-mark.png', 22, 22),
          t('Dr. Sheetal Jain, homoeopathic physician', { s: 17, c: C.ink2 }),
        ]),
        d('Gentle, root-cause care for your whole family.', { s: 74, lh: 1.02, ls: -1.6, width: 640 }),
        t('Personalised homoeopathic treatment for acute and chronic concerns, rooted in unhurried case-taking. Visit the clinic in Shalimar Bagh or consult online from anywhere.', { s: 20, lh: 1.5, c: C.ink2, width: 560 }),
        H({ gap: 22, alignItems: 'center', padding: [8, 0, 0, 0] }, [
          consultBtn(),
          H({ gap: 8, alignItems: 'center' }, [t('Explore 37 conditions', { s: 17, w: 600, c: C.royal, under: true })]),
        ]),
        // pharmacy-label today strip
        H({ name: 'today label', gap: 0, cornerRadius: 6, stroke: C.ink, strokeWidth: 1.25, fill: C.card, padding: 0, alignItems: 'center' }, [
          H({ padding: [10, 14], fill: C.ink, cornerRadius: [5, 0, 0, 5] }, [m('Open today', { c: '#FFFFFF', s: 13.5 })]),
          H({ padding: [10, 16], gap: 18 }, [m('10:00–13:00', { c: C.ink, s: 14 }), m('17:00–20:00', { c: C.ink, s: 14 })]),
          H({ padding: [10, 16], stroke: C.ink, strokeWidth: { left: 1 } }, [m('Shalimar Bagh', { c: C.ink, s: 14 })]),
        ]),
      ]),
      V({ name: 'hero visual', gap: 16, alignItems: 'end' }, [
        kinetic(560, 576),
      ]),
    ]);

    const trust = H({ name: 'trust strip (3, ruled)', width: 'fill_container', padding: [0, 64], height: 116 }, [
      ...[
        ['Qualified physician', 'BHMS (NHMC, Delhi)', 'MD (NHMC, Lucknow)'],
        ['How a first visit works', 'Unhurried case-taking', 'Follow-up support on WhatsApp'],
        ['Two ways to consult', 'Shalimar Bagh clinic', 'Online, India and abroad'],
      ].map(([a, b, c2], i) => V({ width: 'fill_container', height: 'fill_container', gap: 6, padding: [22, i ? 32 : 0, 0, i ? 32 : 0],
        stroke: C.line, strokeWidth: i ? { left: 1, top: 1 } : { top: 1 } }, [
        t(a, { s: 15, c: C.muted }),
        d(b, { s: 25, w: 500 }),
        t(c2, { s: 16, c: C.ink2 }),
      ])),
    ]);

    const pillars = H({ name: 'areas of care teaser', width: 'fill_container', height: 240, padding: [40, 64, 0, 64], gap: 48, fill: C.paper2 }, [
      H({ gap: 18, alignItems: 'end' }, [
        d('37', { s: 150, w: 500, lh: 1, c: C.leafDeep, ls: -4 }),
        V({ gap: 2, padding: [0, 0, 34, 0] }, [
          d('conditions,', { s: 28, w: 500 }), d('four ways in', { s: 28, w: 500 }),
        ]),
      ]),
      H({ width: 'fill_container', gap: 0 }, [
        ['Chronic conditions', 'Joint pain, thyroid, diabetes support, blood pressure'],
        ['Skin and hair', 'Eczema, urticaria, vitiligo, warts, hair fall'],
        ['Lifestyle and stress', 'Anxiety, sleep, migraines, headaches'],
        ['Respiratory and immunity', 'Asthma, allergies, frequent colds, pneumonia recovery'],
      ].map(([a, b], i) => V({ width: 'fill_container', gap: 10, padding: [6, 22, 0, 22], stroke: C.line, strokeWidth: { left: 1 } }, [
        t(`0${i + 1}`, { f: mono, s: 13, c: C.leafDeep }),
        d(a, { s: 23, w: 500, width: 'fill' }),
        t(b, { s: 15.5, lh: 1.45, c: C.ink2, width: 'fill' }),
      ]))),
    ]);

    return [V({ width: 1440, height: 1100, abs: [0, 0] }, [header('Home'), hero, trust, pillars])];
  }

  // ======================= BOARD 00 — tokens, type, logo spec, checklist =======================
  function board00() {
    const sw = (name, hex, role, dark = false) => V({ width: 'fill_container', gap: 0, cornerRadius: 10, clip: true, stroke: C.line, strokeWidth: 1, fill: C.card }, [
      F({ width: 'fill_container', height: 58, fill: hex }),
      V({ padding: [12, 14], gap: 3, width: 'fill_container' }, [
        t(name, { s: 15, w: 600 }), m(hex, { s: 12.5 }), t(role, { s: 13, c: C.muted, width: 'fill' }),
      ]),
    ]);
    const sectionTitle = (s) => d(s, { s: 28, w: 500 });

    const left = V({ name: 'left column', width: 820, gap: 30 }, [
      V({ gap: 14 }, [
        d('Apothecary Daylight', { s: 60, ls: -1.2 }),
        t('A calm, sunlit dispensary. Paper leans green, figures are set large in an old-style serif so the numbers carry the page, and every clinic fact reads like a pharmacy label. One loop moves: the bottle pours, only while you look at it.', { s: 19, lh: 1.5, c: C.ink2, width: 760 }),
      ]),
      V({ gap: 16, width: 'fill_container' }, [
        sectionTitle('Palette'),
        H({ gap: 14, width: 'fill_container' }, [
          sw('Oat paper', C.paper, 'Page ground'), sw('Card', C.card, 'Raised surfaces'), sw('Herb ink', C.ink, 'Text, label bands'),
          sw('Pharmacy green', C.leaf, 'Brand #168A3C, deepened for 5:1'),
        ]),
        H({ gap: 14, width: 'fill_container' }, [
          sw('Deep leaf', C.leafDeep, 'Figures, active nav'), sw('Royal blue', C.royal, 'Links (wordmark)'), sw('Leaf tint', C.leafTint, 'Selected chips'),
          sw('Rule', C.line, 'Hairlines, borders'),
        ]),
      ]),
      V({ gap: 14, width: 'fill_container' }, [
        sectionTitle('Type'),
        H({ gap: 24, alignItems: 'end', width: 'fill_container' }, [
          d('Aa', { s: 80, w: 600, lh: 1 }),
          V({ gap: 6 }, [
            t('Vollkorn 600 / 500', { s: 16, w: 600 }),
            t('Display 74, H2 48, H3 28. Old-style figures do the illustration work.', { s: 15, c: C.ink2, width: 300 }),
          ]),
          V({ gap: 6 }, [
            t('Hanken Grotesk', { s: 22, w: 600 }),
            t('Body 20 / 17 / 15. Labels are sentence case, never tracked caps.', { s: 15, c: C.ink2, width: 230 }),
          ]),
        ]),
        H({ gap: 0, cornerRadius: 6, stroke: C.ink, strokeWidth: 1.25, fill: C.card }, [
          H({ padding: [10, 14], fill: C.ink, cornerRadius: [5, 0, 0, 5] }, [m('DM Mono', { c: '#FFFFFF', s: 14 })]),
          H({ padding: [10, 16] }, [m('Reserved for clinic facts: hours, address, phone numbers, fees.', { c: C.ink, s: 14 })]),
        ]),
      ]),
      V({ gap: 12, width: 'fill_container' }, [
        sectionTitle('Motion tokens'),
        H({ gap: 14 }, [
          ...[['Quick', '120 ms', 'Hover colour'], ['State', '220 ms', 'Chips, tabs'], ['Arrive', '420 ms', 'Card flip, concierge'], ['Loop', '7.2 s', 'Pouring globules']].map(([a, b, c2]) =>
            V({ gap: 2, padding: [10, 14], cornerRadius: 8, fill: C.card, stroke: C.line, strokeWidth: 1, width: 190 }, [
              t(a, { s: 13.5, c: C.muted }), d(b, { s: 24, w: 500 }), t(c2, { s: 13.5, c: C.ink2 }),
            ])),
        ]),
        m('Ease out cubic-bezier(0.16, 1, 0.3, 1). Exits run at 70% of entry. Reduced motion shows the still frame.', { s: 13 }),
      ]),
    ]);

    const logoSpec = V({ name: 'logo spec', width: 'fill_container', gap: 12, padding: 24, cornerRadius: 14, fill: C.card, stroke: C.line, strokeWidth: 1 }, [
      sectionTitle('Header logo, two pieces'),
      t('The bottle emblem and the wordmark are separate images with their own crops, so each can be sized and aligned on its own.', { s: 15.5, lh: 1.45, c: C.ink2, width: 'fill' }),
      H({ gap: 14, alignItems: 'center', padding: [8, 0] }, [
        V({ gap: 8, alignItems: 'center' }, [
          F({ width: 92, height: 90, stroke: C.royal, strokeWidth: 1, strokeDash: [4, 3] }, [IMG('./assets/logo-mark.png', 92, 90, { abs: [0, 0] })]),
          m('logo-mark.svg', { s: 12 }),
        ]),
        V({ gap: 8, alignItems: 'center' }, [m('14', { s: 12, c: C.royal }), R(14, 1, C.royal)]),
        V({ gap: 8, alignItems: 'center' }, [
          F({ width: 236, height: 31, stroke: C.royal, strokeWidth: 1, strokeDash: [4, 3] }, [IMG('./assets/logo-wordmark.png', 236, 31, { abs: [0, 0] })]),
          m('logo-wordmark.svg', { s: 12 }),
        ]),
      ]),
      ...[['Desktop', 'mark 46, wordmark 206, gap 14'], ['Mobile', 'mark 34, wordmark 148, gap 10'], ['Clear space', 'one globule on every side']].map(([a, b]) =>
        H({ gap: 12, width: 'fill_container', padding: [7, 0], stroke: C.line, strokeWidth: { top: 1 } }, [
          t(a, { s: 15, w: 600, width: 110 }), m(b, { s: 13.5, c: C.ink }),
        ])),
      V({ gap: 10, padding: [16, 18], cornerRadius: 10, fill: C.ink, width: 'fill_container' }, [
        H({ gap: 14, alignItems: 'center' }, [IMG('./assets/logo-mark.png', 40, 39), IMG('./assets/logo-wordmark-cream.png', 180, 24)]),
        t('On herb ink the wordmark turns cream; the mark keeps its green.', { s: 13.5, c: '#CFDACB', width: 'fill' }),
      ]),
    ]);

    const checklist = V({ name: 'anti-slop checklist', width: 'fill_container', gap: 9, padding: 24, cornerRadius: 14, stroke: C.ink, strokeWidth: 1.25 }, [
      sectionTitle('Anti-slop checklist'),
      ...[
        'Only real clinic facts. No invented ratings or testimonials.',
        'No tracked-caps eyebrows. No lone italic word in a headline.',
        'Green fills appear on Consult Now and nowhere else.',
        'No three-up icon tiles. Trust facts sit in a ruled strip.',
        'Headline, one line and Consult Now fit at 1280 × 800.',
        'One loop, paused off-screen and under reduced motion.',
      ].map((x) => H({ gap: 10, width: 'fill_container' }, [I('check', 18, C.leaf), t(x, { s: 14.5, lh: 1.35, width: 'fill' })])),
    ]);

    return [H({ abs: [0, 0], width: 1440, height: 1100, padding: [56, 64], gap: 48 }, [left, V({ width: 'fill_container', gap: 20 }, [logoSpec, checklist])])];
  }

  // ======================= BOARD 02 — journey, regional, label, concierge =======================
  function board02() {
    const journey = V({ name: 'consultation journey', width: 'fill_container', padding: [52, 64, 36, 64], gap: 28, fill: C.paper }, [
      H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'end' }, [
        d('How a consultation works', { s: 48, ls: -0.8 }),
        t('Same four steps in the clinic and online.', { s: 18, c: C.ink2 }),
      ]),
      H({ width: 'fill_container', gap: 0 }, [
        ['Send a short note', 'Share your concern, age and preferred mode, Delhi clinic or online, on WhatsApp or the contact form.'],
        ['Unhurried case-taking', 'The first consultation takes time to understand triggers, constitution and medical history before prescribing.'],
        ['Your remedy plan', 'A confirmed slot and an individual remedy plan chosen for your constitution, history and daily rhythm.'],
        ['Follow-up', 'Ongoing follow-up support over WhatsApp as things change, in the clinic or online.'],
      ].map(([a, b], i) => V({ width: 'fill_container', gap: 12, padding: [22, 28, 0, i ? 28 : 0], stroke: C.ink, strokeWidth: { top: 1.25 } }, [
        d(`(0${i + 1})`, { s: 44, w: 500, c: C.leafDeep }),
        d(a, { s: 25, w: 600 }),
        t(b, { s: 16, lh: 1.5, c: C.ink2, width: 'fill' }),
      ]))),
    ]);

    const seg = (opts, active) => H({ padding: 4, cornerRadius: 24, fill: C.paper2, gap: 4 }, opts.map((o) =>
      H({ padding: [9, 18], cornerRadius: 20, fill: o === active ? C.card : undefined, effect: o === active ? shadow(0, 1, 3, '#0E241622') : undefined }, [
        t(o, { s: 15, w: o === active ? 600 : 400, c: o === active ? C.ink : C.muted }),
      ])));
    const tbd = (label) => H({ padding: [5, 10], cornerRadius: 4, fill: C.paper2, stroke: C.line, strokeWidth: 1 }, [m(label, { s: 12.5, c: C.ink })]);
    const modeRow = (icon, title, where, fee, note) => H({ width: 'fill_container', gap: 16, padding: [18, 0], stroke: C.line, strokeWidth: { top: 1 } }, [
      F({ width: 44, height: 44, cornerRadius: 22, fill: C.leafTint, layout: 'horizontal', justifyContent: 'center', alignItems: 'center' }, [I(icon, 20, C.leafDeep)]),
      V({ width: 'fill_container', gap: 4 }, [
        H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'center' }, [t(title, { s: 18, w: 600 }), tbd(fee)]),
        t(where, { s: 15, c: C.ink2, width: 'fill' }),
        note ? m(note, { s: 12.5, c: C.muted }) : null,
      ]),
    ]);
    const regional = V({ name: 'regional consult experience', width: 500, gap: 16, padding: 26, cornerRadius: 16, fill: C.card, stroke: C.line, strokeWidth: 1 }, [
      H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'center' }, [
        d('Consult from where you are', { s: 26, w: 600 }),
      ]),
      H({ gap: 12, alignItems: 'center' }, [seg(['In India', 'International'], 'International'), t('Set from your phone country code', { s: 13.5, c: C.muted })]),
      V({ width: 'fill_container' }, [
        modeRow('video', 'Online, international', 'Video or WhatsApp call with Dr. Sheetal Jain. Remedy plan and follow-up over WhatsApp.', 'USD / GBP / AED · TBD', 'Fees to be published by the clinic'),
        modeRow('smartphone', 'Online, India', 'Same consultation from anywhere in India.', 'INR · TBD', null),
        modeRow('map-pin', 'In the clinic, Delhi', 'BK 1/2, Basement, Shalimar Bagh, New Delhi – 110088', 'INR · TBD', null),
      ]),
      V({ width: 'fill_container', gap: 8, padding: [14, 16], cornerRadius: 10, fill: C.leafTint }, [
        t('Clinic hours in your time zone', { s: 15, w: 600, c: C.leafDeep }),
        H({ gap: 22 }, [
          V({ gap: 2 }, [m('London (GMT)', { s: 12, c: C.muted }), m('04:30–07:30, 11:30–14:30', { s: 13.5, c: C.ink })]),
          V({ gap: 2 }, [m('Dubai (GST)', { s: 12, c: C.muted }), m('08:30–11:30, 15:30–18:30', { s: 13.5, c: C.ink })]),
        ]),
      ]),
    ]);

    const day = (dname, closed) => H({ width: 'fill_container', padding: [7, 0], stroke: C.ink, strokeWidth: { bottom: 0.75 }, justifyContent: 'space_between' }, [
      m(dname, { s: 14, c: C.ink, w: 500 }),
      closed ? m('Closed', { s: 14, c: C.ink, w: 500 }) : m('10:00–13:00   17:00–20:00', { s: 14, c: C.ink }),
    ]);
    const label = V({ name: 'pharmacy label timings', width: 340, gap: 0, cornerRadius: 4, fill: '#FFFEF8', stroke: C.ink, strokeWidth: 1.5,
      effect: shadow(0, 10, 30, '#0E24161A') }, [
      H({ width: 'fill_container', padding: [14, 18], fill: C.ink, justifyContent: 'space_between', alignItems: 'center' }, [
        m('Healing Drops', { s: 15, c: '#FFFFFF', w: 500 }), m('Rx', { s: 18, c: '#A9D8B3', w: 500 }),
      ]),
      V({ width: 'fill_container', padding: [16, 18, 6, 18], gap: 2 }, [
        m('Dr. Sheetal Jain', { s: 15, c: C.ink, w: 500 }), m('BHMS (NHMC, Delhi)', { s: 13 }), m('MD (NHMC, Lucknow)', { s: 13 }),
      ]),
      V({ width: 'fill_container', padding: [10, 18, 6, 18], gap: 0 }, [
        day('Mon'), day('Tue', true), day('Wed'), day('Thu'), day('Fri'), day('Sat'), day('Sun'),
      ]),
      V({ width: 'fill_container', padding: [12, 18, 16, 18], gap: 3 }, [
        m('BK 1/2, Basement, Shalimar Bagh', { s: 13, c: C.ink }), m('New Delhi – 110088', { s: 13, c: C.ink }),
        m('+91 92054 29871   +91 76783 99005', { s: 13, c: C.ink }),
      ]),
      H({ width: 'fill_container', padding: [10, 18], stroke: C.ink, strokeWidth: { top: 1 }, justifyContent: 'space_between' }, [
        m('Shake well. Visit gently.', { s: 12, c: C.muted }), m('Open in Maps', { s: 12, c: C.royal }),
      ]),
    ]);

    const concierge = conciergePanel(380, { compact: true });

    const lower = H({ name: 'lower row', width: 'fill_container', padding: [0, 64, 0, 64], gap: 32 }, [
      regional,
      V({ gap: 14 }, [label, t('Hours, address and numbers share one label component across Home, Contact and the footer.', { s: 14, c: C.muted, width: 330, lh: 1.4 })]),
      V({ gap: 14, alignItems: 'end', width: 'fill_container' }, [concierge, fab(true)]),
    ]);

    return [
      V({ abs: [0, 0], width: 1440, height: 1100 }, [journey, lower]),
    ];
  }

  function fab(open = false) {
    return H({ name: 'floating consult button', height: 58, padding: [0, 22], cornerRadius: 29, fill: open ? C.ink : C.leaf, gap: 10, alignItems: 'center',
      effect: shadow(0, 10, 28, '#0E241640') }, [
      I(open ? 'x' : 'message-circle', 20, '#FFFFFF'), t(open ? 'Close' : 'Consult Now', { s: 16, w: 600, c: '#FFFFFF' }),
    ]);
  }

  function conciergePanel(w, o = {}) {
    const msgLines = CLINIC.waMessage.split('\n');
    const msg = o.topic ? msgLines.map((l) => l.startsWith('What I') ? `${l}${o.topic}` : l) : msgLines;
    return V({ name: 'consult concierge (open)', width: w, gap: 0, cornerRadius: o.sheet ? [24, 24, 0, 0] : 20, fill: C.card, clip: true,
      stroke: C.line, strokeWidth: 1, effect: shadow(0, 24, 60, '#0E241633') }, [
      V({ width: 'fill_container', padding: [20, 22, 14, 22], gap: 6 }, [
        H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'center' }, [
          d('Consult Dr. Sheetal Jain', { s: 22, w: 600 }), o.sheet ? I('x', 20, C.muted) : null,
        ]),
        t('Edit the note below, then send it on WhatsApp or by email.', { s: 14.5, c: C.ink2, width: 'fill', lh: 1.4 }),
      ]),
      H({ width: 'fill_container', padding: [0, 22], gap: 22, stroke: C.line, strokeWidth: { bottom: 1 } }, [
        V({ gap: 8, padding: [8, 0, 0, 0] }, [H({ gap: 7, alignItems: 'center' }, [I('message-circle', 16, C.leafDeep), t('WhatsApp', { s: 15, w: 600 })]), R('fill_container', 2, C.leaf)]),
        V({ gap: 8, padding: [8, 0, 0, 0] }, [H({ gap: 7, alignItems: 'center' }, [I('mail', 16, C.muted), t('Contact', { s: 15, c: C.muted })]), R(1, 2, '#00000000')]),
      ]),
      V({ width: 'fill_container', padding: [16, 22, 20, 22], gap: 14 }, [
        V({ width: 'fill_container', gap: 6 }, [
          H({ width: 'fill_container', justifyContent: 'space_between' }, [t('Your note', { s: 13.5, w: 600, c: C.ink2 }), t('Tap to edit in place', { s: 13, c: C.muted })]),
          V({ width: 'fill_container', padding: [12, 14], cornerRadius: 10, fill: '#FFFFFF', stroke: C.line, strokeWidth: 1, gap: 3 },
            msg.map((l) => l === '' ? R(1, 6, '#00000000') : t(l, { s: 14, lh: 1.4, c: C.ink, width: 'fill' }))),
        ]),
        V({ width: 'fill_container', gap: 6 }, [
          t('Phone', { s: 13.5, w: 600, c: C.ink2 }),
          H({ width: 'fill_container', height: 46, cornerRadius: 10, fill: '#FFFFFF', stroke: C.line, strokeWidth: 1, alignItems: 'center' }, [
            H({ padding: [0, 12], gap: 6, alignItems: 'center', height: 'fill_container', stroke: C.line, strokeWidth: { right: 1 } }, [m(o.cc || '+91', { s: 14, c: C.ink }), I('chevron-down', 14, C.muted)]),
            H({ padding: [0, 12] }, [t('98765 43210', { s: 15, c: C.muted })]),
          ]),
        ]),
        H({ width: 'fill_container', height: 50, cornerRadius: 25, fill: C.leaf, justifyContent: 'center', alignItems: 'center', gap: 10 }, [
          I('send', 17, '#FFFFFF'), t('Send on WhatsApp', { s: 16, w: 600, c: '#FFFFFF' }),
        ]),
        t('Opens WhatsApp with this note to +91 92054 29871.', { s: 12.5, c: C.muted, width: 'fill', align: 'center' }),
      ]),
    ]);
  }

  // ======================= BOARD 03 — Treatments grid + flipped modal =======================
  function board03() {
    const chips = ['All 37', 'Chronic', 'Skin', 'Mind and sleep', 'Breathing', 'Gut', "Women's health", 'Hormonal', 'Urinary'];
    const card = (c, hl) => V({ name: `card ${c.name}`, width: 150, height: 128, cornerRadius: 12, fill: hl ? C.leafTint : C.card, stroke: hl ? C.leaf : C.line, strokeWidth: hl ? 2 : 1,
      alignItems: 'center', justifyContent: 'center', gap: 8, padding: [10, 8] }, [
      IMG(c.img, 58, 58),
      t(c.name, { s: 13, w: 600, align: 'center', width: 'fill', lh: 1.25 }),
    ]);
    const rows = [];
    for (let i = 0; i < CONDITIONS.length; i += 8) rows.push(H({ gap: 16 }, CONDITIONS.slice(i, i + 8).map((c) => card(c, c.name === 'Asthma'))));

    const page = V({ abs: [0, 0], width: 1440, height: 960 }, [
      H({ width: 'fill_container', height: 76, padding: [0, 64], alignItems: 'center', justifyContent: 'space_between', stroke: C.line, strokeWidth: { bottom: 1 } }, [
        logo(0.86),
        H({ gap: 32 }, ['Home', 'Treatments', 'News', 'Research', 'Contact'].map((x) => t(x, { s: 15, w: x === 'Treatments' ? 600 : 400, c: x === 'Treatments' ? C.ink : C.ink2 }))),
        consultBtn({ h: 42, s: 15, px: 18, icon: 16 }),
      ]),
      V({ width: 'fill_container', padding: [32, 64, 20, 64], gap: 18 }, [
        H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'end' }, [
          d('Know more about conditions and care', { s: 40, ls: -0.6 }),
          H({ width: 340, height: 46, cornerRadius: 23, fill: C.card, stroke: C.line, strokeWidth: 1, padding: [0, 16], gap: 10, alignItems: 'center' }, [
            I('search', 17, C.muted), t('Search 37 conditions or symptoms', { s: 15, c: C.muted }),
          ]),
        ]),
        H({ gap: 8 }, chips.map((c, i) => H({ padding: [8, 14], cornerRadius: 18, fill: i === 0 ? C.ink : C.card, stroke: i === 0 ? C.ink : C.line, strokeWidth: 1 }, [
          t(c, { s: 14, w: i === 0 ? 600 : 400, c: i === 0 ? '#FFFFFF' : C.ink2 }),
        ]))),
      ]),
      V({ padding: [0, 64], gap: 16 }, rows),
    ]);

    const g = GUIDES.asthma;
    const modal = H({ name: 'flipped reading modal', width: 880, height: 556, cornerRadius: 20, fill: C.card, clip: true, effect: shadow(0, 40, 90, '#0E241655') }, [
      V({ name: 'card face (front, carried through flip)', width: 300, height: 'fill_container', fill: C.leafTint, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 28 }, [
        IMG(CONDITIONS[4].img, 190, 190),
        m('No. 05 of 37', { s: 13, c: C.leafDeep }),
        t('Breathing and immunity', { s: 15, c: C.ink2 }),
      ]),
      V({ width: 'fill_container', height: 'fill_container', padding: [26, 40, 26, 40], gap: 14 }, [
        H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'center' }, [
          t('Treatment guide', { s: 14, c: C.muted }),
          H({ gap: 10, alignItems: 'center' }, [
            H({ width: 34, height: 34, cornerRadius: 17, stroke: C.line, strokeWidth: 1, justifyContent: 'center', alignItems: 'center' }, [I('chevron-left', 16, C.ink2)]),
            H({ width: 34, height: 34, cornerRadius: 17, stroke: C.line, strokeWidth: 1, justifyContent: 'center', alignItems: 'center' }, [I('chevron-right', 16, C.ink2)]),
            H({ width: 34, height: 34, cornerRadius: 17, fill: C.paper2, justifyContent: 'center', alignItems: 'center' }, [I('x', 16, C.ink)]),
          ]),
        ]),
        d(g.title, { s: 44, ls: -1 }),
        V({ gap: 6, width: 'fill_container' }, [t('What it is', { s: 15, w: 600, c: C.leafDeep }), t(g.about, { s: 16.5, lh: 1.55, c: C.ink, width: 'fill' })]),
        V({ gap: 6, width: 'fill_container' }, [t('Common symptoms', { s: 15, w: 600, c: C.leafDeep }), t(g.symptoms, { s: 16.5, lh: 1.55, c: C.ink, width: 'fill' })]),
        V({ gap: 6, width: 'fill_container' }, [t('How a consultation helps', { s: 15, w: 600, c: C.leafDeep }), t('Your first consultation maps triggers, history and constitution before a remedy is chosen.', { s: 16.5, lh: 1.55, c: C.ink, width: 'fill' })]),
        F({ width: 'fill_container', height: 'fill_container' }),
        H({ width: 'fill_container', gap: 18, alignItems: 'center' }, [
          consultBtn({ h: 50 }),
          t('Your note will already mention asthma', { s: 14, c: C.muted }),
        ]),
      ]),
    ]);

    // origin card position (Asthma: row 0, col 4)
    const ox = 64 + 4 * (150 + 16), oy = 76 + 32 + 46 + 18 + 36 + 20;
    return [
      page,
      R(1440, 960, '#0E2416A6', { abs: [0, 0], name: 'backdrop' }),
      // origin ghost, flip trail
      R(150, 128, '#DCEBD3', { abs: [ox, oy], r: 12, stroke: C.leaf, sw: 2, name: 'origin card (lifted)' }),
      P('M 4 2 C 10 10, 14 16, 16 24', 20, 26, { abs: [ox + 66, oy + 132], stroke: '#DCEBD3', sw: 2, dash: [4, 4] }),
      F({ abs: [(1440 - 880) / 2, 384], width: 880, height: 556 }, [modal]),
      V({ abs: [ox + 172, oy + 30], gap: 4, padding: [10, 14], cornerRadius: 8, fill: '#0E2416F2', stroke: '#DCEBD355', strokeWidth: 1 }, [
        m('Flip: rotateY 0 to 180 deg, 420 ms', { s: 12.5, c: '#DCEBD3' }),
        m('Card scales into the dialog; Esc reverses', { s: 12.5, c: '#DCEBD3' }),
      ]),
    ];
  }

  // ======================= BOARD 04 — mobile x3 =======================
  function board04() {
    const status = (dark = false) => H({ width: 'fill_container', height: 44, padding: [0, 24], alignItems: 'center', justifyContent: 'space_between' }, [
      t('9:41', { s: 15, w: 600, c: dark ? '#FFFFFF' : C.ink }),
      H({ gap: 6, alignItems: 'center' }, [I('signal', 15, dark ? '#FFFFFF' : C.ink), I('wifi', 15, dark ? '#FFFFFF' : C.ink), I('battery-full', 18, dark ? '#FFFFFF' : C.ink)]),
    ]);
    const phone = (label, kids, fill = C.paper) => V({ gap: 16, alignItems: 'center' }, [
      F({ name: `phone ${label}`, width: 390, height: 844, cornerRadius: 44, fill, clip: true, stroke: '#0E241633', strokeWidth: 1, effect: shadow(0, 30, 70, '#0E241633') }, kids),
      t(label, { s: 16, w: 600, c: C.ink2 }),
    ]);
    const mHeader = () => H({ width: 'fill_container', height: 60, padding: [0, 20], alignItems: 'center', justifyContent: 'space_between', stroke: C.line, strokeWidth: { bottom: 1 } }, [
      H({ gap: 10, alignItems: 'center' }, [IMG('./assets/logo-mark.png', 34, 33), IMG('./assets/logo-wordmark.png', 148, 19)]),
      I('menu', 24, C.ink),
    ]);

    const home = phone('Home', [
      V({ abs: [0, 0], width: 390, height: 844 }, [
        status(), mHeader(),
        V({ width: 'fill_container', padding: [26, 22, 0, 22], gap: 16 }, [
          t('Dr. Sheetal Jain, homoeopathic physician', { s: 14.5, c: C.ink2 }),
          d('Gentle, root-cause care for your whole family.', { s: 40, lh: 1.04, ls: -0.8, width: 'fill' }),
          t('Personalised homoeopathic treatment in Shalimar Bagh or online from anywhere.', { s: 16.5, lh: 1.5, c: C.ink2, width: 'fill' }),
        ]),
        F({ width: 'fill_container', height: 300, padding: [0, 22] }, [
          F({ abs: [22, 18], width: 346, height: 270, cornerRadius: [173, 173, 20, 20], clip: true,
            fill: { type: 'gradient', gradientType: 'linear', rotation: 180, colors: [{ color: '#E3ECD6', position: 0 }, { color: '#EFE9D6', position: 1 }] } }, [
            R(70, 600, '#FFFFFF55', { abs: [90, -120], rot: -28 }),
            IMG('./assets/logo-mark.png', 170, 167, { abs: [78, 40] }),
            ...[[0, 9, 1], [22, 8, 0.7], [44, 7, 0.45]].map(([dy, s, op]) => E(s, s, C.leaf, { abs: [236 - s / 2, 206 + dy], op })),
            E(150, 24, null, { abs: [161, 250], stroke: C.leaf, sw: 1.5, op: 0.8 }),
          ]),
        ]),
      ]),
      H({ abs: [20, 844 - 34 - 96], width: 350, height: 96, cornerRadius: 18, fill: C.card, stroke: C.line, strokeWidth: 1, padding: [0, 16], gap: 12, alignItems: 'center',
        effect: shadow(0, 10, 30, '#0E241622') }, [
        V({ width: 'fill_container', gap: 2 }, [m('Open today', { s: 12, c: C.muted }), m('10:00–13:00', { s: 14, c: C.ink }), m('17:00–20:00', { s: 14, c: C.ink })]),
        consultBtn({ h: 48, s: 16, px: 18, icon: 17 }),
      ]),
    ]);

    const g = GUIDES.asthma;
    const modal = phone('Flipped guide', [
      V({ abs: [0, 0], width: 390, height: 844, fill: '#0E2416' }, [status(true)]),
      V({ abs: [0, 64], width: 390, height: 780, cornerRadius: [28, 28, 0, 0], fill: C.card, clip: true }, [
        V({ width: 'fill_container', height: 250, fill: C.leafTint, alignItems: 'center', justifyContent: 'center', gap: 10 }, [
          F({ width: 40, height: 5, cornerRadius: 3, fill: '#0E241633' }),
          IMG(CONDITIONS[4].img, 150, 150),
          m('No. 05 of 37', { s: 12.5, c: C.leafDeep }),
        ]),
        V({ width: 'fill_container', padding: [22, 22], gap: 14 }, [
          d(g.title, { s: 38, ls: -0.6 }),
          V({ gap: 5, width: 'fill_container' }, [t('What it is', { s: 14, w: 600, c: C.leafDeep }), t(g.about, { s: 15.5, lh: 1.5, width: 'fill' })]),
          V({ gap: 5, width: 'fill_container' }, [t('Common symptoms', { s: 14, w: 600, c: C.leafDeep }), t(g.symptoms, { s: 15.5, lh: 1.5, width: 'fill' })]),
        ]),
      ]),
      H({ abs: [0, 844 - 104], width: 390, height: 104, fill: C.card, padding: [14, 20, 30, 20], gap: 12, alignItems: 'center', stroke: C.line, strokeWidth: { top: 1 } }, [
        H({ width: 50, height: 50, cornerRadius: 25, stroke: C.line, strokeWidth: 1, justifyContent: 'center', alignItems: 'center' }, [I('x', 18, C.ink)]),
        H({ width: 'fill_container', height: 52, cornerRadius: 26, fill: C.leaf, justifyContent: 'center', alignItems: 'center', gap: 10 }, [
          I('message-circle', 18, '#FFFFFF'), t('Consult Now about asthma', { s: 16, w: 600, c: '#FFFFFF' }),
        ]),
      ]),
    ]);

    const conc = phone('Concierge sheet', [
      V({ abs: [0, 0], width: 390, height: 844 }, [status(), mHeader(),
        V({ padding: [26, 22], gap: 14, width: 'fill_container' }, [
          d('Gentle, root-cause care for your whole family.', { s: 40, lh: 1.04, ls: -0.8, width: 'fill' }),
        ])]),
      R(390, 844, '#0E241680', { abs: [0, 0] }),
      F({ abs: [0, 844 - 690], width: 390, height: 690 }, [conciergePanel(390, { sheet: true, topic: 'Asthma', cc: '+44' })]),
    ]);

    return [H({ abs: [0, 0], width: 1440, height: 1000, padding: [48, 0], gap: 64, justifyContent: 'center', fill: C.paper2 }, [home, modal, conc])];
  }

  const boards = [];
  const W = 1440, GAP = 200;
  let x = 0;
  const add = (code, title, caption, w, h, kids, fill = C.paper) => {
    const b = board({ code, title, caption, x, y: 0, w, h, fill, boardId: `p01-board-${code}`, screenId: `p01-screen-${code}` }, kids,
      { chip: C.leafDeep, title: C.ink, caption: C.muted });
    boards.push(b); x += w + GAP; return b;
  };

  add('00', 'Tokens, type, logo spec', 'Garden + Dose materials, two-piece header logo, motion tokens, anti-slop checklist', 1440, 1100, board00());
  add('01', 'Desktop homepage', 'Kinetic pouring-globule hero, two-piece logo, unified Consult Now, ruled trust strip', 1440, 1100, board01());
  add('02', 'Journey, regions, hours, concierge', '(01)–(04) journey, India and international consult, pharmacy-label hours, concierge open', 1440, 1100, board02());
  add('03', 'Treatments + flipped modal', '37 illustrated cards; Asthma card flips into the reading dialog', 1440, 960, board03());
  add('04', 'Mobile', 'Home, flipped guide sheet, concierge sheet (390 × 844)', 1440, 1000, board04(), C.paper2);

  const variables = {
    paper: color(C.paper), ink: color(C.ink), leaf: color(C.leaf), royal: color(C.royal), navy: color(C.navy), line: color(C.line),
    'font-display': str(disp), 'font-body': str(body), 'font-mono': str(mono),
  };
  return {
    doc: doc({ fileToken: 'hd-p01-apothecary-daylight', pageId: 'p01-page', pageName: 'Proposal 01 — Apothecary Daylight', variables, boards }),
    renders: boards.map((b) => b.id),
  };
}
