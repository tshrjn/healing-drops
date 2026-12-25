/** Funding and conflict statements, as the source gives them. Publishers often run several declarations together in one block. */
const INTERESTS = String.raw`(?:disclosures? (?:&|and) )?(?:declarations?|statements?) of interests?|(?:(?:disclosures? (?:&|and) )?(?:declarations?|statements?|disclosures?) of )?(?:potential )?(?:competing|conflicts?(?: of)?|conflicting|duality of) (?:financial |personal )?interests?(?: (?:statement|disclosures?|declaration)s?)?|(?:author )?disclosures?(?: statements?)?`;
const OTHERS = String.raw`ethic(?:s|al)\b[^.:]{0,60}|consent (?:for|to)\b[^.:]{0,40}|(?:informed|patient) consent\b[^.:]{0,40}|(?:human|animal) subjects|(?:statements? on )?human and animal rights[^.:]{0,40}|(?:research involving )?human participants[^.:]{0,40}|key messages?[^.:]{0,30}|(?:availability of|data and materials|data (?:availability|sharing)|code availability)[^.:]{0,40}|(?:authors?['’]? |credit )contributions?[^.:]{0,40}|acknowledge?ments?|(?:source of |sources of )?funding(?: (?:statement|information|sources?|disclosure))?|financial support|sources? of support|publisher['’]s note|(?:declaration|use) of (?:generative )?(?:ai|artificial intelligence)[^:]{0,90}|(?:clinical )?trial (?:registration|number)|supplementary[^.:]{0,30}|disclaimer|provenance and peer review`;
const HEADING = new RegExp(String.raw`(?:^|(?<=[.;!?)\]]\s*|\b(?:nil|none)\s+))\s*(?:(?<own>${INTERESTS})|(?:${OTHERS}))\s*:\s*`, "gi");
const LABEL = new RegExp(String.raw`^(?:declarations?\.?\s+)?(?:${INTERESTS}|statement)`, "i");
const PAYERS = /^(?:(?:sources? of |financial )?(?:funding|support)(?:\/support)?)(?: (?:&|and) sponsorship)?(?: (?:information|statement|sources?|disclosure))?/i;
/** Takes off a heading, also one that the source ran into the text: "Declaration of conflicting interestsThe authors declare ...". */
function unlabelled(s: string, heading: RegExp): string {
  const rest = s.slice(s.match(heading)?.[0].length ?? 0);
  return rest !== s && /^\s*(?:[.:]|\p{Lu}|$)/u.test(rest) ? rest.replace(/^\s*[.:]?\s*/, "") : s;
}
const TITLE = new RegExp(String.raw`^\s*(?:${INTERESTS})\s*[.:]?\s*$`, "i");
export const isInterestsTitle = (s: string) => TITLE.test(s);

/** A limit against a source that puts a whole article here. Real statements are far shorter. Shortens at the end of a sentence, and says that it did. */
export function clip(s: string, max = 8000): string {
  if (s.length <= max) return s;
  const end = s.slice(0, max).search(/[.!?](?=[^.!?]*$)/);
  return `${s.slice(0, end > max / 2 ? end + 1 : max).trimEnd()} [Shortened. The rest is at the source.]`;
}

/** Who wrote and approved the paper, which some authors put where their interests belong. */
const WROTE = /(?<=^|[.;] )(?:all )?(?:the )?authors? (?:have |has )?(?:critically |carefully )?(?:read|reviewed|revised|approved|seen|contributed)\b(?![^.]*\b(?:interests?|conflicts?|financ|fund|paid|fees?)\b)[^.]*(?:\.\s*|$)/gi;
/** Starts with a capital. Where the source has lost the first words, that shows. */
const begun = (s: string) => (/^(?:the|all|none|no|nil|we|I|los|las|les|die|der|os|as)\b/.test(s) ? s[0].toUpperCase() + s.slice(1) : /^\p{Ll}/u.test(s) ? `… ${s}` : s);

/** Keeps the competing-interests part of a block that may also hold ethics, consent, funding or key messages. */
export function onlyInterests(text: string | null): string | null {
  if (!text) return null;
  const s = text.trim().replace(/^declarations?\.\s+/i, "");
  const heads = [...s.matchAll(HEADING)];
  const parts = heads.map((m, i) => ({ own: !!m.groups?.own, text: s.slice(m.index + m[0].length, heads[i + 1]?.index).trim() }));
  const own = parts.filter((p) => p.own && p.text).map((p) => p.text);
  // Without a heading of its own, only the words before the first other heading can be about interests.
  const kept = own.length ? own.join(" ") : s.slice(0, heads[0]?.index).trim();
  return begun(clip(unlabelled(kept.replace(/^declarations?\.?$/i, ""), LABEL).replace(WROTE, "").trim())) || null;
}

/** Who paid, without the word "Funding" in front, the "of" that was left of it, or what a word processor printed for a broken link. Some records break off before they name anyone, and those say nothing. */
export function onlyFunding(text: string | null): string | null {
  const s = unlabelled((text ?? "").replace(/;?\s*Error! (?:Hyperlink reference|Reference source|Bookmark) not (?:valid|found|defined)\.?/gi, "").trim(), PAYERS).trim().replace(/^of (?=\p{Lu})/u, "").replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  return /^(?:(?:this|the) (?:study|work|research|project) (?:was|is) )?(?:funded|supported|financed|sponsored)(?: (?:by|in part by))?[.:]?$/i.test(s) ? null : s || null;
}
