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

/**
 * Plain text from source HTML. Only real tags are removed, so "p < 0.05 and n > 30" survives.
 * Tags are stripped before decoding, then once more, because sources sometimes escape their markup.
 */
export function plain(s: string | null | undefined): string {
  const strip = (t: string) => t.replace(/<\/?[a-z][a-z0-9:]*(\s[^<>]*)?\/?>/gi, "");
  return strip(decode(strip(s ?? ""))).replace(/\s+/g, " ").trim();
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
