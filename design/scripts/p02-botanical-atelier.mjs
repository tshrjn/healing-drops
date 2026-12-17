// Proposal 02 — Botanical Atelier & Symptom Concierge
// Hallmark atelier + loom, Buly 1803 catalogue voice, Menkind asymmetric fold, whichai motion lessons.
import { makeKit, CLINIC, CONDITIONS, GUIDES } from './lib.mjs';

export function build() {
  const k = makeKit('b');
  const { F, V, H, T, I, R, E, P, IMG, shadow, board, color, str, doc } = k;

  const C = {
    paper: '#EEE9E1', stock: '#F7F4EE', ink: '#22160E', ink2: '#4B3B2F', muted: '#6E5E50', line: '#CDC2B2', line2: '#B5A893',
    indigo: '#193E8A', indigoDeep: '#122D66', indigoTint: '#DCE3F0', umber: '#3A2A1F', umber2: '#4A372A', cream: '#F3EBDD',
    leaf: '#168A3C', mat: '#E4DDD0',
  };
  const disp = 'Libre Caslon Display', text = 'Libre Caslon Text', body = 'Hanken Grotesk';
  const t = (s, o = {}) => T(s, { f: body, c: C.ink, ...o });
  const d = (s, o = {}) => T(s, { f: disp, c: C.ink, w: 400, ...o });
  const ct = (s, o = {}) => T(s, { f: text, c: C.ink, ...o });

  const btn = (label, o = {}) => H({ name: label, height: o.h || 54, padding: [0, o.px || 26], fill: o.fill || C.indigo, alignItems: 'center', justifyContent: 'center', gap: 12,
    width: o.width }, [
    t(label, { s: o.s || 16.5, w: 600, c: o.c || '#FFFFFF' }), I('arrow-right', o.s ? o.s + 1 : 18, o.c || '#FFFFFF'),
  ]);

  // ======================= BOARD 00 — material system =======================
  function board00() {
    const sw = (name, hex, role, txt = C.ink) => V({ width: 'fill_container', height: 170, fill: hex, padding: 16, justifyContent: 'space_between', stroke: C.line, strokeWidth: 1 }, [
      t(name, { s: 16, w: 600, c: txt }),
      V({ gap: 2 }, [t(hex, { s: 13.5, c: txt, op: 0.85 }), t(role, { s: 13.5, c: txt, op: 0.85 })]),
    ]);
    const rule = () => R('fill_container', 1, C.line2);
    const left = V({ width: 780, gap: 34 }, [
      V({ gap: 16 }, [
        d('Botanical Atelier', { s: 76, ls: -1, lh: 1 }),
        t('A pattern book for a physician who listens. Limewash card stock, umber ink, indigo used as a band or a button and never as a wash. Square corners, hairline rules, no shadows on the page. The first question on the site is the first question in the consulting room.', { s: 18.5, lh: 1.55, c: C.ink2, width: 720 }),
      ]),
      rule(),
      V({ gap: 14, width: 'fill_container' }, [
        ct('Materials', { s: 24 }),
        H({ gap: 0, width: 'fill_container' }, [
          sw('Limewash', C.paper, 'Page'), sw('Card stock', C.stock, 'Mats, panels'), sw('Umber ink', C.ink, 'Text', C.cream),
          sw('Indigo', C.indigo, 'Bands, buttons', '#FFFFFF'), sw('Umber band', C.umber, 'Doctor story', C.cream),
        ]),
      ]),
      rule(),
      V({ gap: 12, width: 'fill_container' }, [
        ct('Editorial scale', { s: 24 }),
        H({ gap: 28, alignItems: 'end' }, [
          d('Listen', { s: 112, lh: 0.95, ls: -2 }),
          V({ gap: 6, padding: [0, 0, 14, 0] }, [
            t('Libre Caslon Display 112 / 72 / 44', { s: 15, w: 600 }),
            t('Libre Caslon Text 24 / 18 for catalogue numbers', { s: 15, c: C.ink2 }),
            t('Hanken Grotesk 18 / 16 / 14 for everything that works', { s: 15, c: C.ink2 }),
          ]),
        ]),
      ]),
      rule(),
      V({ gap: 12, width: 'fill_container' }, [
        ct('Motion', { s: 24 }),
        ...[
          ['Pathway select', 'Tile fills cream, panel opens below, 220 ms ease-out. No bounce.'],
          ['Herbarium flip', 'Mat lifts 2 px, sheet turns on Y to a monograph, 420 ms; exit 280 ms.'],
          ['Hover', 'Colour only, 150 ms, wrapped in hover-capable media query.'],
          ['Reduced motion', 'Every transition becomes an instant cross-fade.'],
        ].map(([a, b]) => H({ gap: 16, width: 'fill_container' }, [t(a, { s: 15, w: 600, width: 170 }), t(b, { s: 15, c: C.ink2, width: 'fill' })])),
      ]),
    ]);
    const right = V({ width: 'fill_container', gap: 28 }, [
      V({ width: 'fill_container', gap: 18, padding: 28, fill: C.stock, stroke: C.line, strokeWidth: 1 }, [
        ct('Logo lockups', { s: 24 }),
        H({ gap: 24, alignItems: 'center', width: 'fill_container', padding: [10, 0] }, [
          V({ gap: 10, alignItems: 'center', width: 190 }, [
            IMG('./assets/logo-mark.png', 76, 75), IMG('./assets/logo-wordmark.png', 180, 24),
            t('Stacked, left rail', { s: 13.5, c: C.muted }),
          ]),
          R(1, 140, C.line),
          V({ gap: 10, alignItems: 'center' }, [
            H({ gap: 10, alignItems: 'center' }, [IMG('./assets/logo-mark.png', 34, 33), IMG('./assets/logo-wordmark.png', 140, 18)]),
            t('Inline, mobile and modals', { s: 13.5, c: C.muted }),
          ]),
        ]),
        H({ gap: 14, padding: [18, 20], fill: C.umber, alignItems: 'center', width: 'fill_container' }, [
          IMG('./assets/logo-mark.png', 42, 41), IMG('./assets/logo-wordmark-cream.png', 180, 24),
          t('On umber: cream wordmark, green mark unchanged', { s: 13.5, c: '#D9CBB6', width: 'fill' }),
        ]),
      ]),
      V({ width: 'fill_container', gap: 12, padding: 28, stroke: C.ink, strokeWidth: 1 }, [
        ct('House rules', { s: 24 }),
        ...[
          'Corners are square. Rules do the separating, not cards.',
          'Indigo appears as a band or a button only.',
          'One question in the fold: what brings you here?',
          'Credentials are shown as a register, not as badges.',
          'Fees appear as tokens until the clinic publishes them.',
          'No invented testimonials, counts or ratings.',
        ].map((x, i) => H({ gap: 14, width: 'fill_container', padding: [8, 0], stroke: C.line, strokeWidth: i ? { top: 1 } : undefined }, [
          ct(String(i + 1), { s: 17, c: C.indigo, width: 18 }), t(x, { s: 15.5, lh: 1.4, width: 'fill' }),
        ])),
      ]),
    ]);
    return [H({ abs: [0, 0], width: 1440, height: 1100, padding: 64, gap: 56 }, [left, right])];
  }

  // ======================= shared: left rail =======================
  const rail = (active) => V({ name: 'index rail', width: 300, height: 'fill_container', fill: C.stock, stroke: C.line, strokeWidth: { right: 1 }, padding: [44, 36], gap: 0 }, [
    V({ gap: 14 }, [IMG('./assets/logo-mark.png', 70, 69, { name: 'logo-mark' }), IMG('./assets/logo-wordmark.png', 214, 28, { name: 'logo-wordmark' })]),
    F({ height: 52, width: 10 }),
    ...['Home', 'Treatments', 'News', 'Research', 'Contact'].map((x, i) => H({ width: 'fill_container', padding: [14, 0], stroke: C.line, strokeWidth: { top: 1 }, justifyContent: 'space_between', alignItems: 'center' }, [
      t(x, { s: 18, w: x === active ? 600 : 400, c: x === active ? C.ink : C.ink2 }),
      x === active ? R(18, 2, C.indigo) : null,
    ])),
    R('fill_container', 1, C.line),
    F({ width: 10, height: 'fill_container' }),
    V({ gap: 6, width: 'fill_container' }, [
      t('Shalimar Bagh, New Delhi', { s: 14.5, w: 600 }),
      t('10:00 AM – 1:00 PM', { s: 14.5, c: C.ink2 }),
      t('5:00 PM – 8:00 PM', { s: 14.5, c: C.ink2 }),
      t('Tuesday closed', { s: 14.5, c: C.ink2 }),
    ]),
    F({ width: 10, height: 22 }),
    btn('Consult Now', { width: 'fill_container', h: 52 }),
  ]);

  // ======================= BOARD 01 — asymmetric fold + pathway finder =======================
  const PATHS = [
    ['Skin and hair', ['Eczema / dermatitis', 'Urticaria', 'Vitiligo', 'Warts']],
    ['Breath and immunity', ['Asthma', 'Pneumonia', 'Tuberculosis']],
    ['Mind, sleep, headaches', ['Anxiety', 'ADHD', 'Headache']],
    ['Digestion and gut', ['Peptic ulcer', 'Haemorrhoids', "Crohn's disease", 'Ulcerative colitis']],
    ["Women's health, hormones", ['PCOS', 'Thyroidism', 'Pelvic inflammatory disease']],
    ['Long-term conditions', ['Diabetes', 'Hypertension', 'Rheumatoid arthritis']],
  ];
  const cond = (name) => CONDITIONS.find((c) => c.name === name);

  function board01() {
    const fold = V({ width: 'fill_container', height: 'fill_container' }, [
      H({ width: 'fill_container', padding: [34, 64, 0, 64], justifyContent: 'space_between' }, [
        t('Healing Drops Homoeopathic Clinic', { s: 15.5, c: C.ink2 }),
        t('In the clinic in Delhi, and online for India and abroad', { s: 15.5, c: C.ink2 }),
      ]),
      H({ width: 'fill_container', padding: [40, 64, 0, 64], gap: 48, alignItems: 'end' }, [
        d('Care that begins by listening.', { s: 150, lh: 0.94, ls: -3.4, width: 660 }),
        V({ width: 'fill_container', gap: 22, padding: [0, 0, 22, 0] }, [
          t('Dr. Sheetal Jain takes the time to understand your history, triggers and constitution before choosing a remedy. Acute or chronic, for every age.', { s: 18.5, lh: 1.55, c: C.ink2, width: 'fill' }),
          V({ gap: 0, width: 'fill_container' }, [
            H({ width: 'fill_container', padding: [10, 0], stroke: C.line2, strokeWidth: { top: 1 }, justifyContent: 'space_between' }, [t('BHMS', { s: 15, w: 600 }), t('NHMC, Delhi', { s: 15, c: C.ink2 })]),
            H({ width: 'fill_container', padding: [10, 0], stroke: C.line2, strokeWidth: { top: 1, bottom: 1 }, justifyContent: 'space_between' }, [t('MD', { s: 15, w: 600 }), t('NHMC, Lucknow', { s: 15, c: C.ink2 })]),
          ]),
        ]),
      ]),
      F({ width: 10, height: 'fill_container' }),
      // Pathway finder band (indigo)
      V({ name: 'symptom pathway finder', width: 'fill_container', fill: C.indigo, padding: [36, 64, 40, 64], gap: 22 }, [
        H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'end' }, [
          d('What brings you here?', { s: 50, c: '#FFFFFF', ls: -0.6 }),
          t('Choose one. Nothing is sent until you press Consult Now.', { s: 15, c: '#C9D3EA' }),
        ]),
        H({ width: 'fill_container', gap: 0 }, PATHS.map(([name], i) => V({ width: 'fill_container', height: 74, padding: [14, 16], gap: 4,
          fill: i === 0 ? C.cream : undefined, stroke: '#FFFFFF59', strokeWidth: i === 0 ? 0 : { top: 1, left: i === 1 ? 0 : 1 } }, [
          ct(String(i + 1).padStart(2, '0'), { s: 13, c: i === 0 ? C.indigo : '#AFC0E3' }),
          t(name, { s: 16, w: 600, c: i === 0 ? C.ink : '#FFFFFF', width: 'fill' }),
        ]))),
        // expanded panel for the selected pathway
        H({ name: 'pathway panel (Skin and hair)', width: 'fill_container', fill: C.cream, padding: [22, 24], gap: 26, alignItems: 'center' }, [
          H({ gap: 12 }, PATHS[0][1].map((n) => V({ width: 120, gap: 8, alignItems: 'center' }, [
            F({ width: 120, height: 100, fill: C.stock, stroke: C.line, strokeWidth: 1, layout: 'horizontal', justifyContent: 'center', alignItems: 'center' }, [IMG(cond(n).img, 72, 72)]),
            t(n, { s: 14, w: 600, align: 'center', width: 'fill' }),
          ]))),
          V({ width: 'fill_container', gap: 14 }, [
            ct('Four guides for skin and hair', { s: 24 }),
            t('Read about each condition, then start a note to Dr. Sheetal Jain with this pathway already filled in.', { s: 15.5, lh: 1.5, c: C.ink2, width: 'fill' }),
            H({ gap: 18, alignItems: 'center' }, [btn('Consult about skin and hair', { h: 50, s: 15.5 }), t('Read guides', { s: 15.5, w: 600, c: C.indigo, under: true })]),
          ]),
        ]),
      ]),
    ]);
    return [H({ abs: [0, 0], width: 1440, height: 1100 }, [rail('Home'), fold])];
  }

  // ======================= BOARD 02 — doctor story, comparison, contact concierge =======================
  function board02() {
    const reg = (a, b, tbd) => H({ width: 'fill_container', padding: [13, 0], stroke: '#F3EBDD40', strokeWidth: { top: 1 } }, [
      t(a, { s: 15, c: '#CDBBA3', width: 170 }),
      tbd ? H({ padding: [3, 8], stroke: '#F3EBDD80', strokeWidth: 1 }, [t(b, { s: 14, c: C.cream })]) : t(b, { s: 16, w: 600, c: C.cream, width: 'fill' }),
    ]);
    const story = H({ name: 'doctor story band', width: 'fill_container', height: 520, fill: C.umber, padding: [56, 64], gap: 56 }, [
      V({ width: 360, height: 'fill_container', padding: 14, fill: C.cream }, [
        V({ width: 'fill_container', height: 'fill_container', fill: '#D8CBB5', justifyContent: 'center', alignItems: 'center', gap: 12, padding: 30 }, [
          I('camera', 30, C.umber2),
          t('Portrait of Dr. Sheetal Jain', { s: 16, w: 600, c: C.umber, align: 'center' }),
          t('To be photographed in the Shalimar Bagh clinic, in daylight. No stock imagery.', { s: 14, c: C.umber2, align: 'center', width: 240, lh: 1.45 }),
        ]),
      ]),
      V({ width: 'fill_container', gap: 20 }, [
        d('Dr. Sheetal Jain', { s: 64, c: C.cream, ls: -1 }),
        t('Homoeopathic physician at Healing Drops in Shalimar Bagh, New Delhi, seeing families in the clinic and patients online across India and abroad. Every first consultation is unhurried: triggers, constitution and medical history come before any remedy.', { s: 18.5, lh: 1.6, c: '#E6DACA', width: 'fill' }),
        V({ width: 'fill_container', gap: 0, padding: [10, 0, 0, 0] }, [
          reg('Degree', 'BHMS, NHMC, Delhi'),
          reg('Postgraduate', 'MD, NHMC, Lucknow'),
          reg('Registration no.', 'To be supplied by the clinic', true),
          reg('Practice', 'Healing Drops Homoeopathic Clinic'),
        ]),
      ]),
    ]);

    const cols = ['In the clinic, Delhi', 'Online, India', 'Online, international'];
    const rows = [
      ['Where', ['BK 1/2, Basement, Shalimar Bagh', 'From home, anywhere in India', 'From home, any country']],
      ['How you meet', ['In person', 'Video or WhatsApp call', 'Video or WhatsApp call']],
      ['Hours', ['10–1 and 5–8 IST', '10–1 and 5–8 IST', 'Shown in your time zone']],
      ['Follow-up', ['WhatsApp support', 'WhatsApp support', 'WhatsApp support']],
      ['Fee', ['INR · TBD', 'INR · TBD', 'USD / GBP / AED · TBD']],
    ];
    const table = V({ name: 'care comparison', width: 'fill_container', gap: 0 }, [
      H({ width: 'fill_container', padding: [0, 0, 14, 0], alignItems: 'end', justifyContent: 'space_between' }, [
        d('Three ways to consult', { s: 40, ls: -0.4 }),
        t('Fees stay as tokens until the clinic publishes them.', { s: 14.5, c: C.muted }),
      ]),
      H({ width: 'fill_container', stroke: C.ink, strokeWidth: { top: 1.5, bottom: 1 } }, [
        F({ width: 150, height: 1 }),
        ...cols.map((c, i) => H({ width: 'fill_container', padding: [12, 14], fill: i === 2 ? C.indigoTint : undefined }, [ct(c, { s: 18 })])),
      ]),
      ...rows.map(([a, vals]) => H({ width: 'fill_container', stroke: C.line, strokeWidth: { bottom: 1 } }, [
        H({ width: 150, padding: [12, 0] }, [t(a, { s: 14.5, c: C.muted })]),
        ...vals.map((v, i) => H({ width: 'fill_container', padding: [12, 14], fill: i === 2 ? '#DCE3F080' : undefined }, [
          v.includes('TBD') ? H({ padding: [3, 8], stroke: C.line2, strokeWidth: 1 }, [t(v, { s: 13.5, w: 600 })]) : t(v, { s: 15, width: 'fill' }),
        ])),
      ])),
    ]);

    const field = (label, ph, o = {}) => V({ width: 'fill_container', gap: 6 }, [
      t(label, { s: 13.5, w: 600, c: C.ink2 }),
      H({ width: 'fill_container', height: o.h || 44, padding: [0, 12], stroke: C.line2, strokeWidth: 1, fill: '#FFFFFF', alignItems: o.h ? 'start' : 'center', gap: 8 }, [
        o.cc ? H({ gap: 4, alignItems: 'center', height: 'fill_container', padding: [0, 10, 0, 0], stroke: C.line, strokeWidth: { right: 1 } }, [t(o.cc, { s: 14.5 }), I('chevron-down', 13, C.muted)]) : null,
        o.h ? V({ padding: [10, 0] }, [t(ph, { s: 14.5, c: C.muted, width: 300, lh: 1.4 })]) : t(ph, { s: 14.5, c: C.muted }),
      ]),
    ]);
    const concierge = V({ name: 'concierge, Contact tab', width: 400, fill: C.stock, stroke: C.ink, strokeWidth: 1, effect: shadow(0, 24, 60, '#22160E40') }, [
      H({ width: 'fill_container', padding: [18, 22], justifyContent: 'space_between', alignItems: 'center', fill: C.indigo }, [
        ct('Write to the clinic', { s: 21, c: '#FFFFFF' }), I('x', 18, '#FFFFFF'),
      ]),
      H({ width: 'fill_container' }, [
        H({ width: 'fill_container', padding: [12, 0], justifyContent: 'center', stroke: C.line, strokeWidth: { bottom: 1, right: 1 } }, [t('WhatsApp', { s: 15, c: C.muted })]),
        H({ width: 'fill_container', padding: [12, 0], justifyContent: 'center', fill: '#FFFFFF' }, [t('Contact', { s: 15, w: 600 })]),
      ]),
      V({ width: 'fill_container', padding: [18, 22, 22, 22], gap: 14, fill: '#FFFFFF' }, [
        field('Name', 'How may we address you?'),
        field('Phone', '98765 43210', { cc: '+971' }),
        field('What would you like to consult on?', 'Tell us gently what you are seeking care for...', { h: 84 }),
        H({ gap: 8, alignItems: 'center' }, [
          H({ padding: [7, 12], stroke: C.line2, strokeWidth: 1 }, [t('Delhi clinic', { s: 14, c: C.ink2 })]),
          H({ padding: [7, 12], fill: C.ink }, [t('Online', { s: 14, w: 600, c: '#FFFFFF' })]),
        ]),
        btn('Send to the clinic', { width: 'fill_container', h: 50, s: 15.5 }),
        t('Or email mail@drsheetaljain.com', { s: 13.5, c: C.muted }),
      ]),
    ]);

    return [
      V({ abs: [0, 0], width: 1440, height: 1100 }, [
        story,
        H({ width: 'fill_container', padding: [48, 64], gap: 48 }, [V({ width: 860 }, [table])]),
      ]),
      V({ abs: [1440 - 64 - 400, 1100 - 40 - 640], gap: 12, alignItems: 'end' }, [concierge,
        H({ height: 54, padding: [0, 22], fill: C.ink, alignItems: 'center', gap: 10 }, [I('x', 18, '#FFFFFF'), t('Close', { s: 15.5, w: 600, c: '#FFFFFF' })])]),
    ];
  }

  // ======================= BOARD 03 — herbarium explorer + monograph =======================
  function board03() {
    const index = V({ name: 'index of 37', width: 340, height: 'fill_container', padding: [30, 30], fill: C.stock, stroke: C.line, strokeWidth: { right: 1 }, gap: 0 }, [
      H({ gap: 10, alignItems: 'center', padding: [0, 0, 20, 0] }, [IMG('./assets/logo-mark.png', 34, 33), IMG('./assets/logo-wordmark.png', 150, 20)]),
      ct('Index of conditions', { s: 22 }),
      F({ height: 12, width: 10 }),
      ...CONDITIONS.map((c) => H({ width: 'fill_container', height: 20.6, alignItems: 'center', gap: 10, fill: c.name.startsWith('Eczema') ? C.indigoTint : undefined }, [
        ct(String(c.n).padStart(2, '0'), { s: 11.5, c: C.muted, width: 20 }),
        t(c.name, { s: 13.5, w: c.name.startsWith('Eczema') ? 600 : 400, c: c.name.startsWith('Eczema') ? C.indigo : C.ink }),
      ])),
    ]);
    const sheet = (c, o = {}) => V({ name: `herbarium mat ${c.name}`, width: 236, height: 300, fill: C.stock, stroke: o.sel ? C.indigo : C.line, strokeWidth: o.sel ? 2 : 1, padding: 14, gap: 12 }, [
      F({ width: 'fill_container', height: 170, fill: C.mat, layout: 'horizontal', justifyContent: 'center', alignItems: 'center', stroke: C.line, strokeWidth: 1 }, [IMG(c.img, 110, 110)]),
      H({ width: 'fill_container', justifyContent: 'space_between' }, [ct(`No. ${String(c.n).padStart(2, '0')}`, { s: 13, c: C.muted }), t(o.group || '', { s: 12.5, c: C.muted })]),
      ct(c.name, { s: 18, width: 'fill', lh: 1.2 }),
    ]);
    const picks = ['Asthma', 'Anxiety', 'Eczema / dermatitis', 'PCOS', 'Thyroidism', 'Headache', 'Urticaria', 'Diabetes'];
    const groups = { Asthma: 'Breath', Anxiety: 'Mind', 'Eczema / dermatitis': 'Skin', PCOS: "Women's", Thyroidism: 'Hormonal', Headache: 'Mind', Urticaria: 'Skin', Diabetes: 'Chronic' };
    const grid = V({ width: 'fill_container', padding: [30, 40], gap: 22 }, [
      H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'end' }, [
        d('The herbarium', { s: 54, ls: -0.8 }),
        H({ gap: 0 }, ['All', 'Skin', 'Breath', 'Mind', 'Gut', "Women's", 'Hormonal'].map((x, i) => H({ padding: [8, 13], fill: i === 2 ? C.ink : undefined, stroke: C.line2, strokeWidth: 1 }, [
          t(x, { s: 14, w: i === 2 ? 600 : 400, c: i === 2 ? '#FFFFFF' : C.ink2 }),
        ]))),
      ]),
      H({ gap: 20 }, picks.slice(0, 4).map((n) => sheet(cond(n), { group: groups[n], sel: n.startsWith('Eczema') }))),
      H({ gap: 20 }, picks.slice(4).map((n) => sheet(cond(n), { group: groups[n] }))),
    ]);

    const g = GUIDES.eczema;
    const sec = (h, body2) => V({ width: 'fill_container', gap: 8, padding: [14, 0, 0, 0], stroke: C.line, strokeWidth: { top: 1 } }, [
      t(h, { s: 14, w: 600, c: C.indigo }), t(body2, { s: 16.5, lh: 1.55, width: 'fill' }),
    ]);
    const mono = V({ name: 'remedy monograph (flipped sheet)', width: 620, height: 820, fill: C.stock, stroke: C.ink, strokeWidth: 1, padding: 18, effect: shadow(0, 40, 90, '#22160E66') }, [
      V({ width: 'fill_container', height: 'fill_container', stroke: C.line, strokeWidth: 1, padding: [26, 32], gap: 16 }, [
        H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'center' }, [
          ct('Monograph No. 11', { s: 15, c: C.muted }),
          H({ gap: 16, alignItems: 'center' }, [I('chevron-left', 18, C.ink2), I('chevron-right', 18, C.ink2), I('x', 20, C.ink)]),
        ]),
        H({ width: 'fill_container', gap: 22, alignItems: 'center' }, [
          F({ width: 140, height: 140, fill: C.mat, stroke: C.line, strokeWidth: 1, layout: 'horizontal', justifyContent: 'center', alignItems: 'center' }, [IMG(cond('Eczema / dermatitis').img, 100, 100)]),
          V({ width: 'fill_container', gap: 8 }, [
            d(g.title, { s: 44, lh: 1.02, width: 'fill' }),
            t('Skin and hair', { s: 15, c: C.muted }),
          ]),
        ]),
        sec('Description', g.about),
        sec('Symptoms', g.symptoms),
        sec('At the first consultation', 'Dr. Sheetal Jain asks about triggers, constitution and medical history before choosing a remedy.'),
        F({ width: 10, height: 'fill_container' }),
        H({ width: 'fill_container', gap: 16, alignItems: 'center' }, [btn('Consult Now', { h: 52 }), t('Your note opens with "Eczema / dermatitis"', { s: 14, c: C.muted })]),
        t('General health information, not medical advice.', { s: 12.5, c: C.muted }),
      ]),
    ]);

    return [
      H({ abs: [0, 0], width: 1440, height: 960 }, [index, grid]),
      R(1440, 960, '#22160E8C', { abs: [0, 0] }),
      F({ abs: [740, 70], width: 620, height: 820 }, [mono]),
      V({ abs: [400, 800], gap: 6, width: 300 }, [
        t('Mat lifts 2 px, the sheet turns over on its Y axis and grows into the monograph. Index row stays highlighted.', { s: 14, lh: 1.45, c: '#F3EBDD', width: 'fill' }),
      ]),
    ];
  }

  // ======================= BOARD 04 — mobile =======================
  function board04() {
    const status = (c = C.ink) => H({ width: 'fill_container', height: 44, padding: [0, 24], alignItems: 'center', justifyContent: 'space_between' }, [
      t('9:41', { s: 15, w: 600, c }), H({ gap: 6, alignItems: 'center' }, [I('signal', 15, c), I('wifi', 15, c), I('battery-full', 18, c)]),
    ]);
    const phone = (label, kids, fill = C.paper) => V({ gap: 16, alignItems: 'center' }, [
      F({ name: `phone ${label}`, width: 390, height: 844, cornerRadius: 44, fill, clip: true, stroke: '#22160E33', strokeWidth: 1, effect: shadow(0, 30, 70, '#22160E33') }, kids),
      t(label, { s: 16, w: 600, c: C.ink2 }),
    ]);
    const mHead = H({ width: 'fill_container', height: 60, padding: [0, 20], alignItems: 'center', justifyContent: 'space_between', stroke: C.line, strokeWidth: { bottom: 1 } }, [
      H({ gap: 10, alignItems: 'center' }, [IMG('./assets/logo-mark.png', 34, 33), IMG('./assets/logo-wordmark.png', 148, 19)]),
      H({ gap: 8, alignItems: 'center' }, [t('Index', { s: 15, w: 600 }), I('menu', 22, C.ink)]),
    ]);

    const fold = phone('Editorial fold', [
      V({ abs: [0, 0], width: 390, height: 844 }, [
        status(), mHead,
        V({ width: 'fill_container', padding: [28, 22, 0, 22], gap: 18 }, [
          d('Care that begins by listening.', { s: 54, lh: 0.98, ls: -1.2, width: 'fill' }),
          t('Dr. Sheetal Jain takes the time to understand your history, triggers and constitution before choosing a remedy.', { s: 16, lh: 1.5, c: C.ink2, width: 'fill' }),
          H({ gap: 10, alignItems: 'center' }, [t('BHMS (NHMC, Delhi)', { s: 13.5, w: 600 }), R(1, 14, C.line2), t('MD (NHMC, Lucknow)', { s: 13.5, w: 600 })]),
          V({ width: 'fill_container', gap: 0, padding: [10, 0, 0, 0] }, [
            H({ width: 'fill_container', padding: [11, 0], stroke: C.line2, strokeWidth: { top: 1 }, justifyContent: 'space_between' }, [t('In the clinic', { s: 15, w: 600 }), t('Shalimar Bagh, Delhi', { s: 15, c: C.ink2 })]),
            H({ width: 'fill_container', padding: [11, 0], stroke: C.line2, strokeWidth: { top: 1, bottom: 1 }, justifyContent: 'space_between' }, [t('Online', { s: 15, w: 600 }), t('India and abroad', { s: 15, c: C.ink2 })]),
          ]),
        ]),
        F({ width: 10, height: 'fill_container' }),
        V({ width: 'fill_container', fill: C.indigo, padding: [22, 22, 34, 22], gap: 14 }, [
          d('What brings you here?', { s: 30, c: '#FFFFFF' }),
          ...PATHS.slice(0, 3).map(([n], i) => H({ width: 'fill_container', padding: [12, 0], stroke: '#FFFFFF59', strokeWidth: { top: 1 }, justifyContent: 'space_between', alignItems: 'center' }, [
            t(n, { s: 16, w: 600, c: '#FFFFFF' }), I('chevron-right', 18, '#C9D3EA'),
          ])),
          t('3 more pathways', { s: 14, c: '#C9D3EA', under: true }),
        ]),
      ]),
    ]);

    const finder = phone('Pathway selected', [
      V({ abs: [0, 0], width: 390, height: 844, fill: C.indigo }, [
        status('#FFFFFF'),
        H({ width: 'fill_container', padding: [8, 20, 0, 20], justifyContent: 'space_between', alignItems: 'center' }, [I('arrow-left', 22, '#FFFFFF'), t('2 of 6', { s: 14, c: '#C9D3EA' })]),
        V({ width: 'fill_container', padding: [20, 22], gap: 8 }, [d('Skin and hair', { s: 42, c: '#FFFFFF' }), t('Four guides. Pick one to read, or start a note.', { s: 15.5, c: '#C9D3EA' })]),
        V({ width: 'fill_container', padding: [0, 22], gap: 10 }, PATHS[0][1].map((n) => H({ width: 'fill_container', height: 92, fill: C.cream, padding: [0, 14], gap: 14, alignItems: 'center' }, [
          F({ width: 66, height: 66, fill: C.stock, layout: 'horizontal', justifyContent: 'center', alignItems: 'center' }, [IMG(cond(n).img, 50, 50)]),
          V({ width: 'fill_container', gap: 2 }, [ct(`No. ${String(cond(n).n).padStart(2, '0')}`, { s: 12, c: C.muted }), t(n, { s: 16.5, w: 600 })]),
          I('chevron-right', 18, C.ink2),
        ]))),
      ]),
      H({ abs: [0, 844 - 100], width: 390, height: 100, fill: C.cream, padding: [16, 20, 30, 20] }, [btn('Consult about skin and hair', { width: 'fill_container', h: 54, s: 15.5 })]),
    ]);

    const fieldM = (label, ph, o = {}) => V({ width: 'fill_container', gap: 6 }, [
      t(label, { s: 13.5, w: 600, c: C.ink2 }),
      H({ width: 'fill_container', height: o.h || 46, padding: [0, 12], stroke: C.line2, strokeWidth: 1, fill: '#FFFFFF', alignItems: o.h ? 'start' : 'center', gap: 8 }, [
        o.cc ? H({ gap: 4, alignItems: 'center', height: 'fill_container', padding: [0, 10, 0, 0], stroke: C.line, strokeWidth: { right: 1 } }, [t(o.cc, { s: 15 }), I('chevron-down', 13, C.muted)]) : null,
        o.h ? V({ padding: [11, 0] }, [t(ph, { s: 15, c: C.muted, width: 300, lh: 1.4 })]) : t(ph, { s: 15, c: C.muted }),
      ]),
    ]);
    const conc = phone('Concierge, Contact tab', [
      V({ abs: [0, 0], width: 390, height: 844, fill: C.stock }, [
        status(),
        H({ width: 'fill_container', padding: [10, 22, 14, 22], justifyContent: 'space_between', alignItems: 'center' }, [ct('Write to the clinic', { s: 26 }), I('x', 22, C.ink)]),
        H({ width: 'fill_container', padding: [0, 22] }, [
          H({ width: 'fill_container', padding: [11, 0], justifyContent: 'center', stroke: C.line2, strokeWidth: 1 }, [t('WhatsApp', { s: 15, c: C.muted })]),
          H({ width: 'fill_container', padding: [11, 0], justifyContent: 'center', fill: C.ink }, [t('Contact', { s: 15, w: 600, c: '#FFFFFF' })]),
        ]),
        V({ width: 'fill_container', padding: [20, 22], gap: 16 }, [
          H({ width: 'fill_container', padding: [10, 12], fill: C.indigoTint, gap: 8, alignItems: 'center' }, [I('leaf', 16, C.indigo), t('Pathway: Skin and hair', { s: 14.5, w: 600, c: C.indigo })]),
          fieldM('Name', 'How may we address you?'),
          fieldM('Phone', '98765 43210', { cc: '+91' }),
          fieldM('What would you like to consult on?', 'Tell us gently what you are seeking care for...', { h: 110 }),
          H({ gap: 8 }, [H({ padding: [8, 14], stroke: C.line2, strokeWidth: 1 }, [t('Delhi clinic', { s: 14.5 })]), H({ padding: [8, 14], fill: C.ink }, [t('Online', { s: 14.5, w: 600, c: '#FFFFFF' })])]),
        ]),
      ]),
      V({ abs: [0, 844 - 124], width: 390, height: 124, fill: C.stock, padding: [14, 22, 30, 22], gap: 8, stroke: C.line, strokeWidth: { top: 1 } }, [
        btn('Send to the clinic', { width: 'fill_container', h: 52, s: 15.5 }),
        t('Or email mail@drsheetaljain.com', { s: 13, c: C.muted }),
      ]),
    ]);

    return [H({ abs: [0, 0], width: 1440, height: 1000, padding: [48, 0], gap: 64, justifyContent: 'center', fill: C.mat }, [fold, finder, conc])];
  }

  const boards = [];
  const GAP = 200;
  let x = 0;
  const add = (code, title, caption, w, h, kids, fill = C.paper) => {
    boards.push(board({ code, title, caption, x, y: 0, w, h, fill, boardId: `p02-board-${code}`, screenId: `p02-screen-${code}` }, kids,
      { chip: C.indigo, title: C.ink, caption: C.muted }));
    x += w + GAP;
  };
  add('00', 'Atelier material system', 'Limewash, umber, indigo bands, Caslon scale, lockups, motion, house rules', 1440, 1100, board00());
  add('01', 'Asymmetric fold + pathway finder', 'Index rail, 150 px Caslon headline, "What brings you here?" in the fold', 1440, 1100, board01());
  add('02', 'Doctor story, care comparison, contact', 'Credentials as a register, three ways to consult, Contact tab open', 1440, 1100, board02());
  add('03', 'Herbarium explorer + monograph', 'Matted sheets, index of 37, flipped monograph for Eczema / dermatitis', 1440, 960, board03());
  add('04', 'Mobile', 'Editorial fold, selected pathway, Contact concierge (390 × 844)', 1440, 1000, board04(), C.mat);

  const variables = {
    paper: color(C.paper), stock: color(C.stock), ink: color(C.ink), indigo: color(C.indigo), umber: color(C.umber), line: color(C.line),
    'font-display': str(disp), 'font-text': str(text), 'font-body': str(body),
  };
  return {
    doc: doc({ fileToken: 'hd-p02-botanical-atelier', pageId: 'p02-page', pageName: 'Proposal 02 — Botanical Atelier & Symptom Concierge', variables, boards }),
    renders: boards.map((b) => b.id),
  };
}
