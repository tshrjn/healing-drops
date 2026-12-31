const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** Characters that take part in no text a reader can see, some of which are letters by name only. */
const UNSEEN = /[\s\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{M}\u115f\u1160\u2800\u3164\uffa0]/gu;
const blank = (s: string) => !s.replace(UNSEEN, "");
/** Marks that turn the order of the letters after them, so that a line can read as something that nobody typed. Hebrew and Arabic are shown in the right order without them. */
export const straight = (s: string) => s.replace(/[\u202a-\u202e\u2066-\u2069]/g, "");
/** A comment as it is kept: at most one empty line in a row, none at either end, and nothing at all when a reader would see nothing. */
export const tidyComment = (raw: string) => (blank(raw) ? "" : straight(raw).replace(/\r\n?|[\u2028\u2029\v\f]/g, "\n").split("\n").map((l) => (blank(l) ? "" : l.trimEnd())).filter((l, i, all) => l || (i > 0 && all[i - 1])).join("\n").trim());

/**
 * Plain text from source HTML. Only real tags are removed, so "p < 0.05 and n > 30" survives.
 * Tags are stripped before decoding, then once more, because sources sometimes escape their markup.
 */
export function plain(s: string | null | undefined): string {
  const strip = (t: string) => t.replace(/<\/?[a-z][a-z0-9:]*(\s[^<>]*)?\/?>/gi, "");
  return strip(decode(strip(s ?? ""))).replace(/\s+/g, " ").trim();
}

const SAME = [/^(introduction|background|context|rationale)$/i, /^(aims?|objectives?|purpose)$/i, /^((materials? and )?methods?|methodology)$/i, /^(results?|findings)$/i, /^(conclusions?|interpretation|discussion)$/i];
/** Bold first letters that a source turned into section names: "The MO: dified NAR: anjo C: riteria". */
const SPLIT = /\b(HOM|H|MO|NAR|C|E|nT): (?=eopath|omeopath|dified|anjo\b|riteria|nT: erotox|erotox)/g;
/** Repairs section names that a source gives twice ("Introduction. Background: ...") or cuts in half ("Background" and then "and purpose. ..."), and leaves out a section that repeats an earlier one word for word. */
export function tidySections<T extends { label: string | null; text: string }>(sections: T[]): T[] {
  return sections.filter((x, i) => sections.findIndex((y) => y.label === x.label && y.text === x.text) === i).map((x) => ({ ...x, text: x.text.replace(SPLIT, "$1") })).map((s) => {
    if (!s.label) return s;
    const again = s.text.match(/^([A-Z][A-Za-z ]{2,24}?)\s*[:.]\s+(?=\S)/), half = s.text.match(/^(and [a-z]+)\. +(?=\p{Lu})/u);
    if (half) return { ...s, label: `${s.label} ${half[1]}`, text: s.text.slice(half[0].length) };
    return again && SAME.some((re) => re.test(s.label!.trim()) && re.test(again[1])) ? { ...s, text: s.text.slice(again[0].length) } : s;
  });
}

/** Library records put a space before a colon, and some write "é" as "e´". */
export const journalName = (s: string) => s.replace(/ :/g, ":").replace(/e´/g, "é");

/** Names and abbreviations that keep their capitals when a title printed in capitals is set in lower case. */
const KEEP = ["Russian Federation", "Republic of Belarus", ...["BY", "GE", "IN", "KZ", "UA", "BR", "DE", "FR", "GB", "IT", "CH", "US"].map((c) => new Intl.DisplayNames("en", { type: "region" }).of(c)!), "COVID-19", "SARS-CoV-2", "HIV", "AIDS", "DNA", "RNA", "ADHD", "AYUSH", "UK", "USA"];
/** A title printed all in capitals, in sentence case. Any other title is returned as it is. */
export function sentenceCase(title: string): string {
  if (title.replace(/[^\p{L}]/gu, "").length < 16 || /\p{Ll}/u.test(title)) return title;
  const low = title.toLowerCase().replace(/^(\P{L}*)(\p{L})/u, (_, a: string, b: string) => a + b.toUpperCase());
  return KEEP.reduce((s, k) => s.replace(new RegExp(`(?<![\\p{L}\\d-])${k}(?![\\p{L}\\d-])`, "giu"), k), low);
}

export function slug(s: string): string {
  return s
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 90);
}

/** Lower case, no accents, one word for homeopathy, homoeopath and homœopathic, and one spelling where British and American English differ. */
export function searchable(s: string): string {
  return s.replace(/œ/gi, "oe").replace(/æ/gi, "ae").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/homoeo/g, "homeo").replace(/\bhomeopath(?:y|i[a-z]*|s)?\b/g, "homeopathy")
    .replace(/rrhoea/g, "rrhea").replace(/\b(an|leuk|isch|hyperglyc|hypoglyc)aem/g, "$1em").replace(/haem/g, "hem").replace(/\b(ortho)?paed/g, "$1ped").replace(/oedema/g, "edema").replace(/tumour/g, "tumor").replace(/\boestr/g, "estr")
    .replace(/\b(random|individual|hospital|standard|character|sensiti|util)is(e|ed|es|ing|ation)\b/g, "$1iz$2");
}
