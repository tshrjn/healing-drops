/** Funding and conflict statements, as the source gives them. Publishers often run several declarations together in one block. */
const INTERESTS = String.raw`(?:(?:declarations?|statements?|disclosures?) of )?(?:potential )?(?:competing|conflicts?(?: of)?|conflicting|duality of) (?:financial |personal )?interests?(?: (?:statement|disclosures?|declaration)s?)?|(?:author )?disclosures?(?: statements?)?`;
const OTHERS = String.raw`ethic(?:s|al)\b[^.:]{0,60}|consent (?:for|to)\b[^.:]{0,40}|(?:informed|patient) consent\b[^.:]{0,40}|(?:human|animal) subjects|(?:statements? on )?human and animal rights[^.:]{0,40}|(?:research involving )?human participants[^.:]{0,40}|key messages?[^.:]{0,30}|(?:availability of|data and materials|data (?:availability|sharing)|code availability)[^.:]{0,40}|(?:authors?['’]? |credit )contributions?[^.:]{0,40}|acknowledge?ments?|(?:source of |sources of )?funding(?: (?:statement|information|sources?|disclosure))?|financial support|publisher['’]s note|(?:declaration|use) of (?:generative )?(?:ai|artificial intelligence)[^:]{0,90}|(?:clinical )?trial (?:registration|number)|supplementary[^.:]{0,30}|disclaimer|provenance and peer review`;
const HEADING = new RegExp(String.raw`(?:^|(?<=[.;!?)\]]\s*))\s*(?:(?<own>${INTERESTS})|(?:${OTHERS}))\s*:\s*`, "gi");
const LABEL = new RegExp(String.raw`^(?:declarations?\.?\s+)?(?:${INTERESTS})[.:]?\s+(?=\p{Lu})`, "iu");
const TITLE = new RegExp(String.raw`^\s*(?:${INTERESTS})\s*[.:]?\s*$`, "i");
export const isInterestsTitle = (s: string) => TITLE.test(s);

/** A limit against a source that puts a whole article here. Real statements are far shorter. Shortens at the end of a sentence, and says that it did. */
export function clip(s: string, max = 8000): string {
  if (s.length <= max) return s;
  const end = s.slice(0, max).search(/[.!?](?=[^.!?]*$)/);
  return `${s.slice(0, end > max / 2 ? end + 1 : max).trimEnd()} [Shortened. The rest is at the source.]`;
}

/** Keeps the competing-interests part of a block that may also hold ethics, consent, funding or key messages. */
export function onlyInterests(text: string | null): string | null {
  if (!text) return null;
  const s = text.trim().replace(/^declarations?\.\s+/i, "");
  const heads = [...s.matchAll(HEADING)];
  const parts = heads.map((m, i) => ({ own: !!m.groups?.own, text: s.slice(m.index + m[0].length, heads[i + 1]?.index).trim() }));
  const own = parts.filter((p) => p.own && p.text).map((p) => p.text);
  // Without a heading of its own, only the words before the first other heading can be about interests.
  const kept = own.length ? own.join(" ") : s.slice(0, heads[0]?.index).trim();
  return clip(kept.replace(/^declarations?\.?$/i, "").replace(new RegExp(LABEL.source, "iu"), "").trim()) || null;
}
