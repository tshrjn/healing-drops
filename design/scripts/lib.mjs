// Shared primitives for the Healing Drops proposal .pen generators (pen.dev schema v2.28).
// IDs are deterministic (prefix + counter) so every rebuild produces an identical file.

export function makeKit(prefix) {
  let n = 0;
  const id = () => `${prefix}${(++n).toString(36).padStart(3, '0')}`;

  const clean = (o) => {
    for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
    return o;
  };

  // Frame. `p` is passed straight through except helpers: abs (absolute position), kids.
  function F(p = {}, kids = []) {
    const { abs, ...rest } = p;
    const o = { type: 'frame', id: p.id || id(), name: p.name || 'frame', ...rest };
    if (abs) { o.layoutPosition = 'absolute'; o.x = abs[0]; o.y = abs[1]; }
    if (!('layout' in o)) o.layout = 'none';
    o.children = kids.flat(Infinity).filter(Boolean);
    return clean(o);
  }
  const V = (p = {}, kids = []) => F({ layout: 'vertical', ...p }, kids);
  const H = (p = {}, kids = []) => F({ layout: 'horizontal', ...p }, kids);

  // Text. o: { f font, s size, w weight, c color, lh, ls, width ('fill' | number), align, italic, op, abs, under }
  function T(content, o = {}) {
    const n = {
      type: 'text', id: id(), name: o.name || String(content).slice(0, 40),
      content: String(content),
      fill: o.c || '$ink',
      fontFamily: o.f || '$font-body',
      fontSize: o.s || 16,
      fontWeight: String(o.w || 400),
    };
    if (o.ls != null) n.letterSpacing = o.ls;
    if (o.lh != null) n.lineHeight = o.lh;
    if (o.width != null) {
      n.textGrowth = 'fixed-width';
      n.width = o.width === 'fill' ? 'fill_container' : o.width;
    }
    if (o.align) n.textAlign = o.align;
    if (o.op != null) n.opacity = o.op;
    if (o.italic) n.fontStyle = 'italic';
    if (o.under) n.underline = true;
    if (o.strike) n.strikethrough = true;
    if (o.rot) n.rotation = o.rot;
    if (o.abs) { n.layoutPosition = 'absolute'; n.x = o.abs[0]; n.y = o.abs[1]; }
    return n;
  }

  const I = (icon, size = 18, c = '$ink', o = {}) => clean({
    type: 'icon', id: id(), name: `icon ${icon}`, library: 'lucide', icon,
    width: size, height: size, fill: c,
    ...(o.abs ? { layoutPosition: 'absolute', x: o.abs[0], y: o.abs[1] } : {}),
  });

  function R(w, h, fill, o = {}) {
    return clean({
      type: 'rectangle', id: id(), name: o.name || 'rect', width: w, height: h, fill,
      cornerRadius: o.r, stroke: o.stroke, strokeWidth: o.stroke ? (o.sw || 1) : undefined,
      strokeDash: o.dash, opacity: o.op, rotation: o.rot, effect: o.effect,
      ...(o.abs ? { layoutPosition: 'absolute', x: o.abs[0], y: o.abs[1] } : {}),
    });
  }

  function E(w, h, fill, o = {}) {
    return clean({
      type: 'ellipse', id: id(), name: o.name || 'ellipse', width: w, height: h ?? w, fill: fill ?? undefined,
      stroke: o.stroke, strokeWidth: o.stroke ? (o.sw || 1) : undefined, strokeDash: o.dash,
      opacity: o.op, innerRadius: o.inner, startAngle: o.start, sweepAngle: o.sweep, effect: o.effect,
      ...(o.abs ? { layoutPosition: 'absolute', x: o.abs[0], y: o.abs[1] } : {}),
    });
  }

  // Path (SVG geometry). viewBox optional.
  function P(geometry, w, h, o = {}) {
    return clean({
      type: 'path', id: id(), name: o.name || 'path', geometry, width: w, height: h,
      viewBox: o.vb, fill: o.fill || '#00000000', stroke: o.stroke, strokeWidth: o.stroke ? (o.sw || 1.5) : undefined,
      strokeLinecap: o.stroke ? 'round' : undefined, strokeLinejoin: o.stroke ? 'round' : undefined,
      opacity: o.op, rotation: o.rot, strokeDash: o.dash,
      ...(o.abs ? { layoutPosition: 'absolute', x: o.abs[0], y: o.abs[1] } : {}),
    });
  }

  // Image as a frame with an image fill (url relative to the .pen file).
  function IMG(url, w, h, o = {}) {
    return F({
      name: o.name || `img ${url.split('/').pop()}`, width: w, height: h,
      fill: { type: 'image', url, mode: o.mode || 'contain' },
      cornerRadius: o.r, abs: o.abs, opacity: o.op, rotation: o.rot,
      stroke: o.stroke, strokeWidth: o.stroke ? (o.sw || 1) : undefined,
    });
  }

  const shadow = (x, y, blur, color) => ({ type: 'shadow', shadowType: 'outer', offset: { x, y }, blur, color });

  // Board wrapper: header label above a fixed-size, clipped screen frame.
  function board({ code, title, caption, x, y, w, h, fill, screenId, boardId }, kids, chrome) {
    const c = chrome || {};
    return V({ id: boardId, name: `Board ${code} — ${title}`, x, y, gap: 22, padding: [32, 72, 96, 72], fill: '#FFFFFF' }, [
      H({ name: 'board label', gap: 14, alignItems: 'center' }, [
        H({ padding: [6, 12], cornerRadius: 4, fill: c.chip || '#14213d' }, [
          T(`Board ${code}`, { f: 'DM Mono', s: 15, w: 500, c: c.chipText || '#FFFFFF' }),
        ]),
        T(title, { f: 'Hanken Grotesk', s: 26, w: 600, c: c.title || '#14213d', ls: -0.3 }),
        caption ? T(caption, { f: 'Hanken Grotesk', s: 17, c: c.caption || '#5b6470' }) : null,
      ]),
      F({ id: screenId, name: `${code} screen`, width: w, height: h, fill, clip: true,
          effect: shadow(0, 16, 40, '#14213d1f') }, kids),
    ]);
  }

  const color = (v) => ({ type: 'color', value: v });
  const str = (v) => ({ type: 'string', value: v });

  function doc({ fileToken, pageId, pageName, variables, boards }) {
    return {
      version: '2.28',
      fileToken,
      variables,
      children: [{ type: 'page', id: pageId, name: pageName, children: boards }],
    };
  }

  return { id, F, V, H, T, I, R, E, P, IMG, shadow, board, color, str, doc };
}

// Authentic clinic facts (from index.html, treatments.html, consult-widget.js). Never invent beyond these.
export const CLINIC = {
  name: 'Healing Drops Homoeopathic Clinic',
  doctor: 'Dr. Sheetal Jain',
  bhms: 'BHMS (NHMC, Delhi)',
  md: 'MD (NHMC, Lucknow)',
  address1: 'BK 1/2, Basement, Shalimar Bagh',
  address2: 'New Delhi – 110088',
  morning: '10:00 AM – 1:00 PM',
  evening: '5:00 PM – 8:00 PM',
  closed: 'Tuesday closed',
  phone1: '+91 92054 29871',
  phone2: '+91 76783 99005',
  wa: 'wa.me/919205429871',
  email: 'mail@drsheetaljain.com',
  qr: 'qr.drsheetaljain.com',
  waMessage: [
    'Hello Dr. Sheetal, I would love to book a consultation at Healing Drops.',
    '',
    'What I\'m reaching out about: ',
    'Age / Date of Birth: ',
    'Preferred mode: Delhi Clinic / Online',
    'Preferred day & time: ',
  ].join('\n'),
};

// The 37 conditions with their existing illustration files (assets/treatments/*).
export const CONDITIONS = [
  ['Anaemia', 'red-blood-cells', 'Chronic'], ['Anxiety', 'fear', 'Mind'], ['ADHD', 'adhd', 'Mind'],
  ["Alzheimer's disease", 'confusion', 'Mind'], ['Asthma', 'asthma', 'Breath'], ['Caries (tooth decay)', 'decayed', 'Chronic'],
  ['Cerebral palsy', 'brainstorm', 'Mind'], ['Diabetes', 'diabetes-1', 'Chronic'], ['Diabetes insipidus', 'diabetes-2', 'Hormonal'],
  ['Down syndrome', 'dna-1', 'Chronic'], ['Eczema / dermatitis', 'dermatitis', 'Skin'], ['Female reproductive diseases', 'uterus', 'Women'],
  ['Headache', 'headache', 'Mind'], ['Hernia', 'intestine-1', 'Gut'], ['Hepatitis', 'hepatitis', 'Gut'],
  ['Hypertension', 'blood-pressure', 'Chronic'], ['Hypotension', 'mental', 'Chronic'], ['Haemorrhoids', 'digestive-system', 'Gut'],
  ["Crohn's disease", 'intestine-1', 'Gut'], ['Ulcerative colitis', 'intestine-2', 'Gut'], ['Jaundice', 'jaundice', 'Gut'],
  ['Liver cirrhosis', 'liver', 'Gut'], ['Leukaemia', 'leukemia', 'Chronic'], ["Parkinson's disease", 'nerves', 'Mind'],
  ['PCOS', 'ovarian-cancer', 'Women'], ['Pelvic inflammatory disease', 'uterus-1', 'Women'], ['Peptic ulcer', 'gastric-1', 'Gut'],
  ['Pneumonia', 'difficulty-breathing', 'Breath'], ['Rheumatoid arthritis', 'symptoms', 'Chronic'], ['Stone', 'stones', 'Urinary'],
  ['Thyroidism', 'thyroid', 'Hormonal'], ['Tuberculosis', 'tuberculosis', 'Breath'], ['Urinary tract infection', 'urinary-tract-infection', 'Urinary'],
  ['Urticaria', 'disease', 'Skin'], ['Vitiligo', 'herpes-1', 'Skin'], ['Varicose veins', 'varicose-veins', 'Chronic'],
  ['Warts', 'wart-1', 'Skin'],
].map(([name, file, group], i) => ({ n: i + 1, name, img: `../assets/treatments/${file}-300x300.png`, group }));

// Verbatim guide text from treatments.html used inside modal mockups.
export const GUIDES = {
  asthma: {
    title: 'Asthma',
    about: 'Asthma is a long-term inflammatory disease of the airways of the lungs, marked by episodic bronchospasms due to increased airway sensitivity to various stimuli, bronchial wall inflammation, and mucus secretion.',
    symptoms: 'Recurrent episodes of wheezing, breathlessness, chest tightness, and cough.',
  },
  eczema: {
    title: 'Eczema / Dermatitis',
    about: 'An inflammatory response to various agents acting on the skin from outside or within the body, such as chemicals and drugs, and hypersensitivity to various antigens.',
    symptoms: 'Itching, erythema with oedema, oozing, and scaling.',
  },
  anxiety: {
    title: 'Anxiety',
    about: 'Anxiety disorders are a cluster of mental disorders characterised by significant and uncontrollable feelings of anxiety and fear, such that social, occupational, and personal functions are significantly impaired.',
    symptoms: 'Restlessness, irritability, easy fatiguability, difficulty concentrating, increased heart rate, chest pain, abdominal pain.',
  },
};

// Real headlines from data/news.json and data/research.json (daily feed).
export const NEWS = [
  { t: 'Indian experts share clinical insights at UK homeopathy congress', src: 'New India Abroad', d: '8 Dec' },
  { t: 'World Homoeopathy Day 2026: History, principles and growth of homoeopathy in India', src: 'DD News', d: '3 Dec' },
  { t: "Homeopathy medicines at more pharmacies? What India's new proposal means", src: 'NDTV', d: '2 Dec' },
  { t: 'AMA hosts conclave on accelerating homeopathy research efforts', src: 'Ahmedabad Mirror', d: '30 Nov' },
  { t: 'Homeopathy and ADHD by Heiner Frei, reviewed by Rochelle Marsden', src: 'Hpathy', d: '16 Nov' },
  { t: 'Homeopathy for Everyone, November 2026', src: 'Hpathy', d: '18 Nov' },
];
export const RESEARCH = [
  { t: 'Homeopathy for Hypertension: A Systematic Review and Meta-Analysis', src: 'J Integr Complement Med', d: '28 Nov' },
  { t: 'The Management of Rheumatoid Arthritis by Registered Homeopaths in South Africa: A Qualitative Study', src: 'Homeopathy (Faculty of Homeopathy)', d: '1 Dec' },
  { t: 'Datura metel in Homoeopathy: Novel Therapeutic Insights from an Open-Label Multicenter Clinical Verification Study', src: 'Complementary Medicine Research', d: '1 Dec' },
  { t: 'AYUSH in oral health care in India: a cross-sectional survey on awareness and utilisation', src: 'Frontiers in Public Health', d: '12 Nov' },
  { t: 'Empirical Validation of the 72-item Systematic Miasmatic Assessment Tool Checklist', src: 'Homeopathy (Faculty of Homeopathy)', d: '24 Nov' },
];
