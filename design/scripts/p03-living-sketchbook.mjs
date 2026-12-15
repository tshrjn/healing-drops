// Proposal 03 — Living Sketchbook & Moodboard Ecosystem
// Microsoft FreeHand + pins-xi + Carefree + Stink Studios + @HomHeals omnichannel recaps.
import { makeKit, CLINIC, NEWS, RESEARCH } from './lib.mjs';

export function build() {
  const k = makeKit('c');
  const { F, V, H, T, I, R, E, P, IMG, shadow, board, color, str, doc } = k;

  const C = {
    sun: '#FFF9EE', sun2: '#FDEFD6', ink: '#14213D', ink2: '#3C4763', muted: '#6B7389', royal: '#193E8A', leaf: '#168A3C',
    grid: '#E3EBF6', paper: '#FFFDF8',
    mint: '#7CC4A8', coral: '#F26450', blue: '#6F8FC4', ochre: '#E0B46C', hi: '#FFE872', pen: '#D92A5E',
    chalk: '#1D2925', chalk2: '#26342F', chalkW: '#EEEBE1', cMint: '#9FE3C6', cCoral: '#FF9A88', cBlue: '#A9C0F5', cOchre: '#F4D08A',
  };
  const disp = 'Fraunces', body = 'Newsreader', hand = 'Caveat';
  const t = (s, o = {}) => T(s, { f: body, c: C.ink, ...o });
  const d = (s, o = {}) => T(s, { f: disp, c: C.ink, w: 500, ...o });
  const h = (s, o = {}) => T(s, { f: hand, c: C.ink, w: 700, ...o });

  // ---------- sketch primitives ----------
  const RADII = [[24, 14, 26, 12], [14, 26, 12, 24], [26, 12, 22, 16], [12, 22, 16, 26]];
  const gridPaper = (w, hgt, step = 26, col = C.grid, abs = [0, 0]) => F({ name: 'notebook grid', abs, width: w, height: hgt, clip: true }, [
    ...Array.from({ length: Math.ceil(w / step) }, (_, i) => R(1, hgt, col, { abs: [i * step, 0] })),
    ...Array.from({ length: Math.ceil(hgt / step) }, (_, i) => R(w, 1, col, { abs: [0, i * step] })),
  ]);
  const tape = (x, y, w = 86, rot = -4, col = '#FFF1A8C8') => R(w, 24, col, { abs: [x, y], rot, name: 'tape' });

  // A pinned card: wash block offset behind a wobbly ink card, with optional tape.
  function pin({ x, y, w, hgt, wash, rot = 0, i = 0, tapeAt, fill = '#FFFFFF', stroke = C.ink, dark = false }, kids) {
    const r = RADII[i % 4];
    return F({ name: 'pin', abs: [x, y], width: w + 14, height: hgt + 14, rotation: rot }, [
      R(w, hgt, wash, { abs: [12, 12], r: RADII[(i + 1) % 4], op: dark ? 0.35 : 0.75, name: 'watercolour wash' }),
      V({ abs: [0, 0], width: w, height: hgt, cornerRadius: r, fill, stroke, strokeWidth: 2.5, padding: [18, 18, 16, 18], gap: 10, clip: true }, kids),
      tapeAt != null ? tape(tapeAt, -10, 84, -3, dark ? '#F4D08A55' : '#FFF1A8D0') : null,
    ]);
  }
  const srcBadge = (s, col, dark) => H({ padding: [3, 9], cornerRadius: [10, 6, 10, 6], fill: dark ? 'transparent' : col + '40', stroke: dark ? col : undefined, strokeWidth: dark ? 1.5 : undefined }, [
    t(s, { s: 13, w: 600, c: dark ? col : C.ink }),
  ]);

  // Doodles (icon-sized ink sketches)
  const DOODLE = {
    sprig: 'M10 62 C 18 44, 28 26, 48 6 M 21 42 C 9 38, 5 29, 7 20 C 15 24, 21 31, 21 42 M 31 29 C 35 19, 43 14, 52 14 C 50 23, 42 29, 31 29 M 38 21 C 34 12, 36 5, 41 1',
    bottle: 'M20 4 h14 v9 h-14 z M15 13 h24 l5 9 v34 a7 7 0 0 1 -7 7 h-20 a7 7 0 0 1 -7 -7 v-34 z M18 34 h18 M27 28 v12',
    globules: 'M8 8 a5 5 0 1 0 0.1 0 M26 16 a4 4 0 1 0 0.1 0 M14 28 a6 6 0 1 0 0.1 0 M34 34 a3.5 3.5 0 1 0 0.1 0',
    squiggle: 'M2 22 C 14 4, 26 40, 40 18 C 48 6, 56 20, 64 14 M56 8 L 64 14 L 58 22',
    star: 'M20 2 L 24 15 L 38 15 L 27 23 L 31 37 L 20 29 L 9 37 L 13 23 L 2 15 L 16 15 Z',
  };
  const doodle = (name, x, y, size, col, o = {}) => P(DOODLE[name], size, size, { abs: [x, y], stroke: col, sw: o.sw || 2, rot: o.rot, name: `doodle ${name}` });

  const consultPill = (o = {}) => H({ name: 'Consult Now', height: o.h || 50, padding: [0, o.px || 24], cornerRadius: [26, 22, 26, 22], fill: o.fill || C.ink, alignItems: 'center', gap: 10 }, [
    I('message-circle', o.icon || 18, o.c || '#FFFFFF'), t('Consult Now', { s: o.s || 17, w: 600, c: o.c || '#FFFFFF' }),
  ]);
  const logo = (s = 1, cream = false) => H({ gap: 12 * s, alignItems: 'center' }, [
    IMG('./assets/logo-mark.png', 44 * s, 43 * s, { name: 'logo-mark' }),
    IMG(cream ? './assets/logo-wordmark-cream.png' : './assets/logo-wordmark.png', 200 * s, 26 * s, { name: 'logo-wordmark' }),
  ]);
  const nav = (active, dark = false) => H({ width: 'fill_container', height: 84, padding: [0, 56], alignItems: 'center', justifyContent: 'space_between' }, [
    logo(1, dark),
    H({ gap: 30, alignItems: 'center' }, ['Home', 'Treatments', 'News', 'Research', 'Contact'].map((x) => V({ gap: 2, alignItems: 'center' }, [
      t(x, { s: 17, w: x === active ? 600 : 400, c: dark ? (x === active ? C.chalkW : '#B9C2BC') : (x === active ? C.ink : C.ink2) }),
      x === active ? P('M2 6 C 20 1, 40 9, 58 3', 60, 8, { stroke: dark ? C.cMint : C.coral, sw: 2.5 }) : null,
    ]))),
    consultPill(dark ? { fill: C.cMint, c: C.chalk, h: 46, s: 16 } : { h: 46, s: 16 }),
  ]);

  // ======================= BOARD 00 — dual-register system =======================
  function board00() {
    const chip = (name, hex, txt = C.ink, sub) => V({ width: 112, gap: 5 }, [
      F({ width: 112, height: 72, cornerRadius: [22, 12, 24, 10], fill: hex, stroke: txt === '#FFFFFF' ? undefined : '#14213D22', strokeWidth: 1 }),
      t(name, { s: 14.5, w: 600 }), t(sub || hex, { s: 13, c: C.muted, width: 'fill' }),
    ]);
    const dchip = (name, hex) => V({ width: 122, gap: 6 }, [
      F({ width: 122, height: 64, cornerRadius: [20, 10, 22, 10], stroke: hex, strokeWidth: 2.5 }),
      t(name, { s: 14.5, w: 600, c: C.chalkW }), t(hex, { s: 13, c: '#9FB0A8' }),
    ]);
    const daylight = V({ name: 'register 1: clinic daylight', width: 560, height: 'fill_container', fill: C.sun, padding: [56, 40], gap: 28 }, [
      h('Register one: clinic daylight', { s: 40, c: C.royal }),
      t('Home, Treatments and Contact stay calm and sunlit. Fraunces for headlines, Newsreader for reading, one navy Consult Now.', { s: 17.5, lh: 1.5, c: C.ink2, width: 'fill' }),
      H({ gap: 14 }, [chip('Sunlit paper', C.sun), chip('Warm sun', C.sun2), chip('Navy ink', C.ink, '#FFFFFF', C.ink), chip('Royal blue', C.royal, '#FFFFFF', C.royal)]),
      V({ gap: 8, width: 'fill_container' }, [
        d('Gentle care for your family’s health.', { s: 46, ls: -0.8, lh: 1.05, width: 'fill' }),
        t('Fraunces 500, 80 / 44 / 28. Newsreader 20 / 17 / 15.', { s: 15, c: C.muted }),
      ]),
      t('Newsreader body copy sits at 17 to 20 px with a 1.5 line height, so a guide on asthma or a fee table reads like a printed leaflet.', { s: 18, lh: 1.5, width: 'fill' }),
      consultPill(),
      V({ gap: 10, padding: [18, 20], cornerRadius: 14, fill: C.sun2, width: 'fill_container' }, [logo(0.9), t('Two-piece logo: mark and wordmark sized separately', { s: 14.5, c: C.ink2 })]),
    ]);
    const sketch = V({ name: 'register 2: sketchbook', width: 560, height: 'fill_container', fill: C.paper, padding: [56, 40], gap: 24, clip: true }, [
      gridPaper(560, 1100, 26, C.grid),
      F({ width: 'fill_container', height: 54 }, [
        R(400, 22, C.hi, { abs: [0, 28], r: [12, 6, 14, 8] }),
        h('Register two: sketchbook', { s: 46, abs: [4, 0] }),
      ]),
      t('News, Research and HomeoHeals get the hand: Caveat titles over a highlighter swipe, watercolour washes offset behind wobbly ink cards, tape, doodles kept to icon size.', { s: 17.5, lh: 1.5, c: C.ink2, width: 'fill' }),
      H({ gap: 12 }, [chip('Mint wash', C.mint, C.ink, 'Hpathy, journals'), chip('Coral wash', C.coral, C.ink, 'Policy, India'), chip('Blue wash', C.blue, C.ink, 'Research'), chip('Ochre wash', C.ochre, C.ink, 'Newsletter')]),
      F({ width: 'fill_container', height: 330 }, [
        pin({ x: 0, y: 14, w: 250, hgt: 150, wash: C.mint, rot: 1.2, i: 0, tapeAt: 80 }, [
          srcBadge('Hpathy', C.mint), t('Ink wobble card', { s: 19, w: 600 }), t('2.5 px ink, uneven radii, offset wash, ±1.2° tilt', { s: 14.5, c: C.ink2, width: 'fill' }),
        ]),
        pin({ x: 210, y: 150, w: 250, hgt: 150, wash: C.coral, rot: -1.4, i: 1 }, [
          srcBadge('NDTV', C.coral), t('Same source, same wash', { s: 19, w: 600 }), t('Every outlet keeps its colour across visits.', { s: 14.5, c: C.ink2, width: 'fill' }),
        ]),
        doodle('sprig', 300, 10, 52, C.leaf), doodle('bottle', 380, 20, 48, C.royal), doodle('globules', 20, 220, 44, C.coral), doodle('squiggle', 90, 250, 60, C.ink),
      ]),
      V({ gap: 4 }, [h('Caveat 700 for titles and margin notes', { s: 28 }), t('Never for body copy, prices, hours or anything a patient must read twice.', { s: 15, c: C.muted })]),
    ]);
    const chalk = V({ name: 'register 2b: chalkboard dark', width: 320, height: 'fill_container', fill: C.chalk, padding: [56, 30], gap: 22 }, [
      h('Chalkboard dark', { s: 42, c: C.chalkW }),
      t('Same moodboard at night. Washes become chalk outlines; paper becomes slate.', { s: 16.5, lh: 1.5, c: '#C9D2CC', width: 'fill' }),
      H({ gap: 12 }, [dchip('Chalk mint', C.cMint), dchip('Chalk coral', C.cCoral)]),
      H({ gap: 12 }, [dchip('Chalk blue', C.cBlue), dchip('Chalk ochre', C.cOchre)]),
      V({ gap: 8, padding: [16, 16], cornerRadius: [20, 10, 22, 12], stroke: C.chalkW, strokeWidth: 2, width: 'fill_container' }, [
        t('Slate #1D2925 with chalk #EEEBE1 gives 12.6:1. Chalk mint on slate gives 10.2:1.', { s: 15, lh: 1.45, c: C.chalkW, width: 'fill' }),
      ]),
      V({ gap: 8, width: 'fill_container' }, [
        t('Motion', { s: 16, w: 600, c: C.chalkW }),
        ...['Cards settle from a 1.5° tilt to 0 on hover, 200 ms ease-out', 'Highlighter swipe draws left to right once, 600 ms', 'Theme toggle cross-fades 220 ms, remembers the choice', 'Reduced motion: no tilt, no draw-on'].map((x) =>
          H({ gap: 8, width: 'fill_container' }, [h('~', { s: 20, c: C.cMint }), t(x, { s: 14.5, c: '#C9D2CC', width: 'fill', lh: 1.4 })])),
      ]),
    ]);
    return [H({ abs: [0, 0], width: 1440, height: 960 }, [daylight, sketch, chalk])];
  }
  // Board 00 layout needs fixed widths for the two light registers.

  // ======================= BOARD 01 — sunlit homepage bridged into the sketchbook =======================
  function board01() {
    const hero = F({ name: 'sunlit hero', width: 1440, height: 600 }, [
      F({ abs: [0, 0], width: 1440, height: 600, fill: { type: 'gradient', gradientType: 'radial', center: { x: 0.82, y: 0.15 }, size: { width: 1.3, height: 1.6 },
        colors: [{ color: '#FFE7B8', position: 0 }, { color: '#FFF4DE', position: 0.45 }, { color: C.sun, position: 1 }] } }),
      // window-light shadow bars
      R(70, 900, '#FFFFFF66', { abs: [1060, -200], rot: -22 }), R(30, 900, '#FFFFFF55', { abs: [1170, -200], rot: -22 }),
      V({ abs: [0, 0], width: 1440 }, [nav('Home')]),
      V({ abs: [56, 128], width: 700, gap: 24 }, [
        t('Dr. Sheetal Jain, BHMS (NHMC, Delhi), MD (NHMC, Lucknow)', { s: 17, c: C.ink2 }),
        d('Gentle care for your family’s health.', { s: 80, lh: 1.02, ls: -1.8, width: 700 }),
        t('Personalised, holistic homoeopathic treatment for acute and chronic concerns, at the clinic in Shalimar Bagh and online across India and abroad.', { s: 20, lh: 1.5, c: C.ink2, width: 600 }),
        H({ gap: 20, alignItems: 'center' }, [consultPill(), t('Browse 37 conditions', { s: 17, w: 600, c: C.royal, under: true })]),
      ]),
      // polaroid of the clinic mark with handwritten caption
      F({ abs: [930, 110], width: 360, height: 420, rotation: -3 }, [
        R(340, 400, '#00000014', { abs: [12, 14], r: 6 }),
        V({ abs: [0, 0], width: 340, height: 400, fill: '#FFFFFF', padding: [18, 18, 0, 18], gap: 14, cornerRadius: 4, stroke: '#14213D1A', strokeWidth: 1 }, [
          F({ width: 'fill_container', height: 290, fill: { type: 'gradient', gradientType: 'linear', rotation: 180, colors: [{ color: '#E8F1E2', position: 0 }, { color: '#FBEFD6', position: 1 }] }, layout: 'horizontal', justifyContent: 'center', alignItems: 'center' }, [
            IMG('./assets/logo-mark.png', 190, 187),
          ]),
          h('open 10–1 and 5–8', { s: 30, c: C.ink, width: 'fill', align: 'center' }),
        ]),
        tape(124, -12, 96, 2),
      ]),
      h('closed Tuesdays!', { s: 26, c: C.pen, abs: [1180, 540], rot: 4 }),
    ]);

    // torn / ruled transition into the sketchbook
    const bridge = F({ name: 'sketchbook bridge', width: 1440, height: 500, fill: C.paper }, [
      gridPaper(1440, 500),
      P('M0 10 C 120 0, 200 22, 340 8 S 600 20, 760 6 S 1060 22, 1200 8 S 1380 16, 1440 6 L 1440 0 L 0 0 Z', 1440, 24, { abs: [0, 0], fill: C.sun, name: 'torn edge' }),
      F({ abs: [56, 46], width: 460, height: 60 }, [R(420, 24, C.hi, { abs: [2, 32], r: [12, 6, 14, 8] }), h('Today on HomeoHeals', { s: 50, abs: [4, 0] })]),
      t('Every morning at 6 AM IST: homoeopathy news and new PubMed and Europe PMC papers, pinned to one board.', { s: 17.5, c: C.ink2, abs: [56, 118], width: 560 }),
      t('Read the full News board', { s: 17, w: 600, c: C.royal, under: true, abs: [1180, 72] }),
      pin({ x: 56, y: 196, w: 300, hgt: 190, wash: C.coral, rot: -1.5, i: 0, tapeAt: 100 }, [
        H({ gap: 8 }, [srcBadge('NDTV', C.coral), t(NEWS[2].d, { s: 13.5, c: C.muted })]),
        t(NEWS[2].t, { s: 21, w: 600, lh: 1.25, width: 'fill' }),
        h('policy, India', { s: 22, c: '#C23B2A' }),
      ]),
      pin({ x: 400, y: 184, w: 300, hgt: 200, wash: C.blue, rot: 1.2, i: 1 }, [
        H({ gap: 8 }, [srcBadge('PubMed', C.blue), t(RESEARCH[0].d, { s: 13.5, c: C.muted })]),
        t(RESEARCH[0].t, { s: 21, w: 600, lh: 1.25, width: 'fill' }),
        t(RESEARCH[0].src, { s: 14.5, c: C.ink2, width: 'fill' }),
      ]),
      pin({ x: 744, y: 200, w: 300, hgt: 170, wash: C.mint, rot: -0.8, i: 2, tapeAt: 40 }, [
        H({ gap: 8 }, [srcBadge('New India Abroad', C.mint), t(NEWS[0].d, { s: 13.5, c: C.muted })]),
        t(NEWS[0].t, { s: 21, w: 600, lh: 1.25, width: 'fill' }),
      ]),
      pin({ x: 1088, y: 168, w: 296, hgt: 270, wash: C.ochre, rot: 1.8, i: 3, tapeAt: 106, fill: '#FFFBEA' }, [
        h('Get HomeoHeals in your inbox', { s: 30, lh: 1.05, width: 'fill' }),
        t('Free daily digest from Healing Drops. Unsubscribe any time.', { s: 15.5, c: C.ink2, width: 'fill', lh: 1.4 }),
        H({ width: 'fill_container', height: 44, cornerRadius: [14, 8, 16, 8], stroke: C.ink, strokeWidth: 2, fill: '#FFFFFF', padding: [0, 12], alignItems: 'center' }, [t('you@example.com', { s: 15, c: '#9AA0AE' })]),
        H({ height: 40, padding: [0, 16], cornerRadius: [14, 8, 16, 8], fill: C.ink, alignItems: 'center' }, [t('Subscribe', { s: 15, w: 600, c: '#FFFFFF' })]),
      ]),
      doodle('sprig', 1030, 440, 48, C.leaf), doodle('globules', 360, 440, 40, C.coral), doodle('star', 720, 150, 26, C.ochre, { sw: 2 }),
    ]);

    return [V({ abs: [0, 0], width: 1440, height: 1100 }, [hero, bridge])];
  }

  // ======================= News moodboard (light + dark share the layout) =======================
  const TOPICS = ['All', 'Clinics and policy', 'Research', 'Events', 'Books and reviews', 'Children'];
  const ITEMS = [
    { kind: 'news', it: NEWS[2], wash: 'coral', tag: 'policy', h: 196 },
    { kind: 'research', it: RESEARCH[0], wash: 'blue', tag: 'meta-analysis', h: 214 },
    { kind: 'news', it: NEWS[0], wash: 'mint', tag: 'congress', h: 176 },
    { kind: 'signup', wash: 'ochre', h: 250 },
    { kind: 'news', it: NEWS[1], wash: 'ochre', tag: 'history', h: 176 },
    { kind: 'research', it: RESEARCH[1], wash: 'mint', tag: 'qualitative', h: 236 },
    { kind: 'news', it: NEWS[3], wash: 'coral', tag: 'research push', h: 176 },
    { kind: 'news', it: NEWS[4], wash: 'blue', tag: 'book review', h: 176 },
    { kind: 'research', it: RESEARCH[3], wash: 'blue', tag: 'oral health', h: 214 },
    { kind: 'news', it: NEWS[5], wash: 'mint', tag: 'monthly', h: 140 },
    { kind: 'research', it: RESEARCH[2], wash: 'ochre', tag: 'clinical verification', h: 236 },
    { kind: 'research', it: RESEARCH[4], wash: 'coral', tag: 'miasms', h: 196 },
  ];
  const srcLabel = (x) => x.kind === 'research' ? 'PubMed' : x.it.src;

  function moodboard(dark) {
    const W = 1440, Hh = 1050;
    const ink = dark ? C.chalkW : C.ink;
    const washOf = (w) => dark ? { mint: C.cMint, coral: C.cCoral, blue: C.cBlue, ochre: C.cOchre }[w] : C[w];
    const kids = [];
    kids.push(dark ? R(W, Hh, C.chalk, { abs: [0, 0] }) : R(W, Hh, C.paper, { abs: [0, 0] }));
    kids.push(gridPaper(W, Hh, 26, dark ? '#FFFFFF0D' : C.grid));
    kids.push(V({ abs: [0, 0], width: W }, [nav('News', dark)]));
    // title block
    kids.push(F({ abs: [56, 104], width: 620, height: 92 }, [
      R(520, 30, dark ? '#9FE3C640' : C.hi, { abs: [4, 52], r: [14, 6, 16, 8] }),
      h('Homoeopathy News', { s: 78, c: ink, abs: [0, 0] }),
    ]));
    kids.push(t('Curated every morning at 6 AM IST from Google News, Hpathy, PubMed and Europe PMC. Links, headlines and dates only.', { s: 17.5, c: dark ? '#C9D2CC' : C.ink2, abs: [58, 206], width: 640 }));
    // theme toggle
    kids.push(H({ abs: [1180, 128], padding: 4, cornerRadius: [20, 14, 22, 12], stroke: ink, strokeWidth: 2, gap: 4 }, [
      H({ padding: [7, 14], cornerRadius: [16, 10, 18, 10], fill: dark ? undefined : C.ink, gap: 6, alignItems: 'center' }, [I('sun', 16, dark ? '#9FB0A8' : '#FFFFFF'), t('Paper', { s: 15, w: 600, c: dark ? '#9FB0A8' : '#FFFFFF' })]),
      H({ padding: [7, 14], cornerRadius: [16, 10, 18, 10], fill: dark ? C.cMint : undefined, gap: 6, alignItems: 'center' }, [I('moon', 16, dark ? C.chalk : C.muted), t('Chalkboard', { s: 15, w: 600, c: dark ? C.chalk : C.muted })]),
    ]));
    // topic chips
    kids.push(H({ abs: [56, 262], gap: 10 }, TOPICS.map((x, i) => H({ padding: [8, 16], cornerRadius: RADII[i % 4], rotation: [0.8, -1, 0.6, -0.6, 1, -0.8][i],
      fill: i === 0 ? (dark ? C.cMint : C.ink) : (dark ? undefined : '#FFFFFF'), stroke: i === 0 ? undefined : ink, strokeWidth: 2 }, [
      t(x, { s: 15.5, w: 600, c: i === 0 ? (dark ? C.chalk : '#FFFFFF') : ink }),
    ]))));
    // masonry: 4 columns
    const colX = [56, 400, 744, 1088], colW = 296;
    const colY = [330, 346, 326, 332];
    ITEMS.forEach((x, idx) => {
      const col = idx % 4;
      const y = colY[col];
      colY[col] += x.h + 40;
      const rot = [-1.4, 1, -0.6, 1.6, 0.8, -1.2, 1.3, -0.9, 1.1, -1.5, 0.7, -0.8][idx];
      const fill = dark ? C.chalk2 : (x.kind === 'signup' ? '#FFFBEA' : '#FFFFFF');
      const stroke = dark ? washOf(x.wash) : C.ink;
      let content;
      if (x.kind === 'signup') {
        content = [
          h('HomeoHeals, daily', { s: 32, lh: 1.05, c: ink, width: 'fill' }),
          t('Today’s board in your inbox at 6 AM IST. Free, unsubscribe any time.', { s: 15.5, lh: 1.4, c: dark ? '#C9D2CC' : C.ink2, width: 'fill' }),
          H({ width: 'fill_container', height: 44, cornerRadius: [14, 8, 16, 8], stroke: ink, strokeWidth: 2, fill: dark ? C.chalk : '#FFFFFF', padding: [0, 12], alignItems: 'center' }, [t('you@example.com', { s: 15, c: '#9AA0AE' })]),
          H({ height: 40, padding: [0, 16], cornerRadius: [14, 8, 16, 8], fill: dark ? C.cOchre : C.ink, alignItems: 'center' }, [t('Subscribe', { s: 15, w: 600, c: dark ? C.chalk : '#FFFFFF' })]),
        ];
      } else {
        content = [
          H({ gap: 8, alignItems: 'center' }, [srcBadge(srcLabel(x), washOf(x.wash), dark), t(x.it.d, { s: 13.5, c: dark ? '#9FB0A8' : C.muted })]),
          t(x.it.t, { s: x.it.t.length > 80 ? 18.5 : 20.5, w: 600, lh: 1.25, c: ink, width: 'fill' }),
          x.kind === 'research' ? t(x.it.src, { s: 14, c: dark ? '#C9D2CC' : C.ink2, width: 'fill' }) : null,
          h(x.tag, { s: 22, c: dark ? washOf(x.wash) : { mint: C.leaf, coral: '#C23B2A', blue: C.royal, ochre: '#8A5C0A' }[x.wash] }),
        ];
      }
      kids.push(pin({ x: colX[col], y, w: colW, hgt: x.h, wash: washOf(x.wash), rot, i: idx, tapeAt: idx % 3 === 0 ? 100 : null, fill, stroke, dark }, content));
    });
    // doodles
    kids.push(doodle('sprig', 1320, 220, 52, dark ? C.cMint : C.leaf));
    kids.push(doodle('bottle', 720, 104, 50, dark ? C.cBlue : C.royal));
    kids.push(doodle('globules', 800, 120, 40, dark ? C.cCoral : C.coral));
    kids.push(doodle('star', 1000, 280, 24, dark ? C.cOchre : C.ochre));
    return kids;
  }

  // ======================= BOARD 03 — chalkboard + lab-notebook research =======================
  function board03() {
    const left = F({ name: 'chalkboard news (dark)', abs: [0, 0], width: 1440, height: 1050, clip: true }, moodboard(true));
    // Lab notebook research overlay panel at right
    const entries = RESEARCH.slice(0, 4);
    const lab = F({ name: 'lab-notebook research view', abs: [722, 300], width: 700, height: 760 }, [
      R(680, 740, '#00000055', { abs: [12, 14], r: [8, 4, 8, 4] }),
      F({ abs: [0, 0], width: 680, height: 740, fill: C.paper, cornerRadius: [8, 4, 8, 4], clip: true }, [
        gridPaper(680, 740, 22, C.grid),
        R(2, 740, '#F2A0A0', { abs: [64, 0] }),
        ...[90, 270, 450, 630].map((y) => E(16, 16, '#1D2925', { abs: [22, y] })),
        V({ abs: [92, 30], width: 556, gap: 16 }, [
          H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'center' }, [
            F({ width: 260, height: 60 }, [R(200, 22, C.hi, { abs: [0, 34], r: [12, 6, 14, 8] }), h('Research', { s: 56, abs: [2, -4] })]),
            t('Lab notebook view', { s: 14.5, c: C.muted }),
          ]),
          t('New clinical trials and reviews from PubMed and Europe PMC, newest first.', { s: 15.5, c: C.ink2, width: 'fill' }),
          ...entries.map((r, i) => V({ width: 'fill_container', gap: 6, padding: [12, 0, 12, 0], stroke: '#14213D33', strokeWidth: { top: 1 } }, [
            H({ gap: 10, alignItems: 'center' }, [
              h(`${i + 1}.`, { s: 24, c: C.pen }),
              t(r.src, { s: 13.5, w: 600, c: C.royal }), t(r.d, { s: 13.5, c: C.muted }),
            ]),
            t(r.t, { s: 17, w: 600, lh: 1.3, width: 'fill' }),
            H({ gap: 14 }, [t('Read on PubMed', { s: 14, w: 600, c: C.royal, under: true }), t('Share to @HomHeals', { s: 14, c: C.muted })]),
          ])),
        ]),
        h('weekly digest goes out on LinkedIn', { s: 24, c: C.pen, abs: [360, 690], rot: -2 }),
      ]),
    ]);
    return [left, lab];
  }

  // ======================= BOARD 04 — @HomHeals social recap studio + mobile =======================
  function board04() {
    const slide = (kids, fill = C.paper, gridOn = true, dark = false) => F({ name: 'IG slide 1080x1350 @40%', width: 432, height: 540, fill, clip: true, cornerRadius: 6,
      stroke: '#14213D22', strokeWidth: 1, effect: shadow(0, 16, 40, '#14213D26') }, [gridOn ? gridPaper(432, 540, 18, dark ? '#FFFFFF0F' : C.grid) : null, ...kids]);
    const handle = (dark) => H({ abs: [24, 500], gap: 8, alignItems: 'center' }, [IMG('./assets/logo-mark.png', 22, 22), t('@HomHeals', { s: 14, w: 600, c: dark ? C.chalkW : C.ink })]);
    const dots = (n, dark) => H({ abs: [360, 506], gap: 6 }, [0, 1, 2].map((i) => E(7, 7, i === n ? (dark ? C.cMint : C.ink) : (dark ? '#FFFFFF40' : '#14213D30'))));

    const s1 = slide([
      R(300, 26, C.hi, { abs: [26, 150], r: [12, 6, 14, 8] }),
      h('This week in', { s: 40, abs: [28, 70] }),
      h('homoeopathy', { s: 64, abs: [26, 112] }),
      t('1 to 8 December 2026', { s: 17, c: C.ink2, abs: [30, 202] }),
      pin({ x: 30, y: 250, w: 170, hgt: 150, wash: C.coral, rot: -3, i: 0, tapeAt: 50 }, [t('Pharmacies', { s: 18, w: 600 }), t('NDTV', { s: 13, c: C.muted })]),
      pin({ x: 220, y: 270, w: 170, hgt: 150, wash: C.blue, rot: 2.5, i: 1 }, [t('Hypertension review', { s: 18, w: 600, width: 'fill' }), t('PubMed', { s: 13, c: C.muted })]),
      doodle('sprig', 360, 40, 44, C.leaf), handle(), dots(0),
    ]);
    const s2 = slide([
      h('News', { s: 34, c: C.coral, abs: [28, 34] }),
      pin({ x: 26, y: 90, w: 366, hgt: 250, wash: C.coral, rot: -1, i: 2, tapeAt: 140 }, [
        H({ gap: 8 }, [srcBadge('NDTV', C.coral), t('2 Dec', { s: 13, c: C.muted })]),
        t(NEWS[2].t, { s: 25, w: 600, lh: 1.2, width: 'fill' }),
      ]),
      h('Swipe for the research', { s: 26, abs: [30, 390], rot: -2 }), doodle('squiggle', 260, 382, 56, C.ink),
      handle(), dots(1),
    ]);
    const s3 = slide([
      h('Research', { s: 34, c: C.cMint, abs: [28, 34] }),
      V({ abs: [28, 92], width: 376, gap: 12, padding: 18, cornerRadius: [22, 12, 24, 10], stroke: C.cBlue, strokeWidth: 2.5 }, [
        t('J Integr Complement Med, 28 Nov', { s: 13.5, c: C.cBlue }),
        t(RESEARCH[0].t, { s: 24, w: 600, lh: 1.2, c: C.chalkW, width: 'fill' }),
        t('Read on PubMed, link in bio', { s: 15, c: '#C9D2CC' }),
      ]),
      V({ abs: [28, 360], width: 376, gap: 6 }, [
        t('Consult Dr. Sheetal Jain', { s: 18, w: 600, c: C.chalkW }),
        t('qr.drsheetaljain.com', { s: 16, c: C.cMint }),
      ]),
      handle(true), dots(2, true),
    ], C.chalk, true, true);

    const xCard = F({ name: 'X daily thread card 1200x675 @40%', width: 480, height: 270, fill: '#FFFFFF', cornerRadius: 12, clip: true, stroke: '#14213D22', strokeWidth: 1, effect: shadow(0, 12, 30, '#14213D1F') }, [
      gridPaper(480, 270, 18),
      F({ abs: [22, 16], width: 300, height: 44 }, [R(250, 16, C.hi, { abs: [0, 26], r: [8, 4, 10, 6] }), h('HomeoHeals daily, 8 Dec', { s: 30, abs: [2, 0] })]),
      V({ abs: [22, 72], width: 436, gap: 9 }, [NEWS[0], NEWS[2], NEWS[3]].map((n, i) => H({ gap: 10, width: 'fill_container' }, [
        h(`${i + 1}/`, { s: 20, c: C.coral }), t(n.t, { s: 14.5, w: 600, lh: 1.25, width: 'fill' }),
      ]))),
      H({ abs: [22, 236], gap: 8, alignItems: 'center' }, [IMG('./assets/logo-mark.png', 18, 18), t('@HomHeals  thread 1 of 4', { s: 12.5, c: C.muted })]),
    ]);
    const liCard = F({ name: 'LinkedIn PubMed digest 1200x628 @40%', width: 480, height: 252, fill: C.paper, cornerRadius: 12, clip: true, stroke: '#14213D22', strokeWidth: 1, effect: shadow(0, 12, 30, '#14213D1F') }, [
      R(2, 252, '#F2A0A0', { abs: [40, 0] }),
      V({ abs: [58, 18], width: 400, gap: 8 }, [
        H({ width: 'fill_container', justifyContent: 'space_between', alignItems: 'center' }, [h('Clinical digest', { s: 28, c: C.royal }), t('Week 49', { s: 12.5, c: C.muted })]),
        ...RESEARCH.slice(0, 2).map((r) => V({ width: 'fill_container', gap: 2, padding: [6, 0], stroke: '#14213D22', strokeWidth: { top: 1 } }, [
          t(r.t, { s: 13, w: 600, lh: 1.25, width: 'fill' }), t(`${r.src}, ${r.d}`, { s: 11.5, c: C.muted }),
        ])),
      ]),
      H({ abs: [58, 224], gap: 8, alignItems: 'center' }, [IMG('./assets/logo-mark.png', 16, 16), t('Healing Drops Homoeopathic Clinic, curated from PubMed', { s: 11.5, c: C.muted })]),
    ]);

    // mobile news moodboard
    const status = () => H({ width: 'fill_container', height: 44, padding: [0, 24], alignItems: 'center', justifyContent: 'space_between' }, [
      t('9:41', { s: 15, w: 600 }), H({ gap: 6, alignItems: 'center' }, [I('signal', 15, C.ink), I('wifi', 15, C.ink), I('battery-full', 18, C.ink)]),
    ]);
    const mpin = (x, y, w, hh, wash, rot, i, kids, tapeAt) => pin({ x, y, w, hgt: hh, wash, rot, i, tapeAt }, kids);
    const phone = F({ name: 'mobile news moodboard 390x844', width: 390, height: 844, cornerRadius: 44, fill: C.paper, clip: true, stroke: '#14213D33', strokeWidth: 1, effect: shadow(0, 30, 70, '#14213D33') }, [
      gridPaper(390, 844, 22),
      V({ abs: [0, 0], width: 390 }, [status(), H({ width: 'fill_container', height: 56, padding: [0, 18], alignItems: 'center', justifyContent: 'space_between' }, [
        H({ gap: 9, alignItems: 'center' }, [IMG('./assets/logo-mark.png', 32, 31), IMG('./assets/logo-wordmark.png', 140, 18)]), I('menu', 24, C.ink),
      ])]),
      F({ abs: [18, 110], width: 330, height: 60 }, [R(250, 18, C.hi, { abs: [2, 34], r: [10, 5, 12, 6] }), h('Homoeopathy News', { s: 44, abs: [0, 0] })]),
      H({ abs: [18, 178], gap: 8 }, ['All', 'Policy', 'Research', 'Events'].map((x, i) => H({ padding: [6, 12], cornerRadius: RADII[i], fill: i === 0 ? C.ink : '#FFFFFF', stroke: C.ink, strokeWidth: 1.5 }, [t(x, { s: 14, w: 600, c: i === 0 ? '#FFFFFF' : C.ink })]))),
      mpin(16, 232, 160, 190, C.coral, -1.2, 0, [srcBadge('NDTV', C.coral), t('Homeopathy medicines at more pharmacies?', { s: 16, w: 600, lh: 1.2, width: 'fill' })], 50),
      mpin(198, 246, 160, 160, C.blue, 1.2, 1, [srcBadge('PubMed', C.blue), t('Hypertension: a systematic review', { s: 16, w: 600, lh: 1.2, width: 'fill' })]),
      mpin(16, 450, 160, 170, C.mint, 0.8, 2, [srcBadge('Hpathy', C.mint), t('Homeopathy and ADHD, a book review', { s: 16, w: 600, lh: 1.2, width: 'fill' })]),
      mpin(198, 434, 160, 220, C.ochre, -1, 3, [h('HomeoHeals, daily', { s: 24, lh: 1, width: 'fill' }), t('6 AM IST, free.', { s: 14, c: C.ink2 }), H({ height: 36, padding: [0, 12], cornerRadius: [12, 6, 14, 6], fill: C.ink, alignItems: 'center' }, [t('Subscribe', { s: 14, w: 600, c: '#FFFFFF' })])], 40),
      mpin(16, 650, 160, 150, C.coral, -0.6, 0, [srcBadge('DD News', C.coral), t('World Homoeopathy Day 2026', { s: 16, w: 600, lh: 1.2, width: 'fill' })]),
      H({ abs: [218, 770], height: 50, padding: [0, 18], cornerRadius: [26, 22, 26, 22], fill: C.ink, alignItems: 'center', gap: 8, effect: shadow(0, 10, 24, '#14213D40') }, [I('message-circle', 17, '#FFFFFF'), t('Consult Now', { s: 15.5, w: 600, c: '#FFFFFF' })]),
    ]);

    const label = (s) => t(s, { s: 15, w: 600, c: C.ink2 });
    return [H({ abs: [0, 0], width: 1960, height: 1100, padding: [56, 56], gap: 64, fill: C.sun2 }, [
      V({ gap: 40 }, [
        V({ gap: 14 }, [
          H({ gap: 14, alignItems: 'end' }, [h('@HomHeals recap studio', { s: 48 }), t('Built from the same daily feed as the News board. Export at 2.5x for native sizes.', { s: 16, c: C.ink2 })]),
          H({ gap: 24 }, [V({ gap: 10 }, [s1, label('Instagram 1/3, cover')]), V({ gap: 10 }, [s2, label('Instagram 2/3, news')]), V({ gap: 10 }, [s3, label('Instagram 3/3, research, chalkboard')])]),
        ]),
        H({ gap: 24 }, [V({ gap: 10 }, [xCard, label('X daily thread card, 1200 × 675')]), V({ gap: 10 }, [liCard, label('LinkedIn PubMed digest, 1200 × 628')]),
          V({ width: 336, gap: 12, padding: [20, 22], cornerRadius: [22, 12, 24, 10], stroke: C.ink, strokeWidth: 2, fill: '#FFFFFF' }, [
            h('How a recap is made', { s: 28 }),
            ...[['1', 'scripts/build_feed.py writes the day’s news and research at 06:00 IST.'], ['2', 'Top items keep their source wash colour and tag from the News board.'], ['3', 'Each frame exports at 2.5x: 1080 × 1350, 1200 × 675, 1200 × 628.']].map(([n, x]) =>
              H({ gap: 10, width: 'fill_container' }, [h(n, { s: 22, c: '#C23B2A' }), t(x, { s: 14.5, lh: 1.4, width: 'fill' })])),
          ]),
        ]),
      ]),
      V({ gap: 10, alignItems: 'center' }, [phone, label('Mobile News moodboard, 2 columns')]),
    ])];
  }

  const boards = [];
  const GAP = 200;
  let x = 0;
  const add = (code, title, caption, w, h2, kids, fill = C.sun) => {
    boards.push(board({ code, title, caption, x, y: 0, w, h: h2, fill, boardId: `p03-board-${code}`, screenId: `p03-screen-${code}` }, kids,
      { chip: C.coral, title: C.ink, caption: C.muted }));
    x += w + GAP;
  };
  add('00', 'Dual-register brand system', 'Clinic daylight, sketchbook washes and ink wobble, chalkboard dark', 1440, 960, board00());
  add('01', 'Sunlit homepage into the sketchbook', 'Daylight clinic fold, torn-paper bridge into today’s HomeoHeals pins', 1440, 1100, board01());
  add('02', 'News moodboard, paper', 'Notebook grid, offset washes, tilted pins, topic chips, taped signup', 1440, 1050, moodboard(false), C.paper);
  add('03', 'News, chalkboard + research notebook', 'Dark register with the lab-notebook Research view open', 1440, 1050, board03(), C.chalk);
  add('04', '@HomHeals recap studio + mobile', 'Instagram carousel, X thread card, LinkedIn digest, mobile moodboard', 1960, 1100, board04(), C.sun2);

  const variables = {
    sun: color(C.sun), ink: color(C.ink), royal: color(C.royal), mint: color(C.mint), coral: color(C.coral), blue: color(C.blue), ochre: color(C.ochre),
    highlighter: color(C.hi), chalk: color(C.chalk), 'chalk-white': color(C.chalkW),
    'font-display': str(disp), 'font-body': str(body), 'font-hand': str(hand),
  };
  return {
    doc: doc({ fileToken: 'hd-p03-living-sketchbook', pageId: 'p03-page', pageName: 'Proposal 03 — Living Sketchbook & Moodboard Ecosystem', variables, boards }),
    renders: boards.map((b) => b.id),
  };
}
