import { slug } from "./text";
import type { Paper } from "./types";

/**
 * Companies that make or sell homeopathic medicines, or medicines made in a like way. Listed only where the name itself, a paper here, the
 * company's own website or a public register of medicines says so. `says` is quoted from `paper` as printed. `site` is the page of the company
 * that shows it, and `register` an entry in the register.
 */
type Maker = {
  /** As a reader sees it. */ name: string; /** How statements on funding and conflicts write it. */ named: RegExp; /** Its page here, when authors gave it as their address. */ id?: string;
  /** The kind of medicines, when a paper calls them something other than homeopathic. */ kind?: string; /** What it is, where "makes medicines" would say more, or something else, than the paper does. */ is?: string; why: string; says?: string; paper?: string; site?: string; register?: string; /** The words are in the full text of the paper, and not in its record. */ inText?: true;
};
export const MAKERS: Maker[] = [
  { name: "Heel", named: /\bHeel\b/, id: "biologische-heilmittel-heel-gmbh", why: "A paper here calls it", says: "a manufacturer of Homeopathic Preparations", paper: "42865583" },
  { name: "Deutsche Homöopathie-Union (DHU)", named: /\bDHU\b|Homöopathi(?:e|sche)-Union/, id: "deutsche-homoopathie-union", why: "The name means “German homeopathy union”, and a paper here names the company that makes its medicines as", says: "DHU-Arzneimittel GmbH & Co. KG", paper: "41819482" },
  { name: "Hevert-Arzneimittel", named: /\bHevert\b/, id: "hevert-arzneimittel-gmbh", why: "The name says that it makes medicines, and a review here of research on homeopathic preparations says:", says: "none of the publications included in this review used Hevert products", paper: "29377709" },
  { name: "Cassella-med", named: /\bCassella/, id: "cassella-med-gmbh", why: "A trial here of a homeopathic cough syrup calls it", says: "the marketing authorisation holder of the study product", paper: "29558782" },
  { name: "H.N. Cristiano", named: /\bH\.?N\.?[- ]Cristiano\b/, id: "hn-cristiano-homeopathic-laboratory-and-pharmacy", why: "The name says that it is a homeopathic laboratory and pharmacy." },
  { name: "Dr. Willmar Schwabe India", named: /\bSchwabe India\b/, id: "willmar-schwabe-india-pvt-ltd", why: "A study here names it as the source of the homeopathic medicines it used:", says: "The potencies of 6CH, 30CH, and 200CH (Dr. Willmar Schwabe India", paper: "41242067", inText: true },
  { name: "Dr. Willmar Schwabe", named: /\bSchwabe GmbH\b/, id: "willmar-schwabe-gmbh", is: "a company of the Schwabe group, which Deutsche Homöopathie-Union (DHU) belongs to", why: "The Schwabe group includes Deutsche Homöopathie-Union (DHU), which makes homeopathic medicines, as its own website says.", site: "https://www.schwabe-group.com/en/about-us/history" },
  { name: "Boiron", named: /\bboiron\b/i, why: "A paper here calls it a", says: "pharmaceutical company producing homeopathic medicines", paper: "37598770" },
  { name: "Standard Homeopathic (Hyland’s)", named: /\bStandard Homeopathic\b|\bHyland[’']?s\b/, why: "A paper here calls it", says: "a US-based manufacturer of homeopathic medicines", paper: "31785596" },
  { name: "Similasan", named: /\bSimilasan\b/, why: "A case report here is about its", says: "homeopathic eye drops (Similasan Pink Eye Relief)", paper: "29042447" },
  { name: "Guna", named: /\bGUNA\b|\bGuna (?:S\.?p\.?A|Laborator)/, why: "A paper here calls it", says: "one of the pharmaceutical companies manufacturing and distributing homeopathically prepared signaling molecules", paper: "34798672" },
  { name: "Weleda", named: /\bWeleda\b/i, kind: "anthroposophic", why: "A paper here names it as one of", says: "two manufacturers of anthroposophic medicinal products", paper: "37805577" },
  { name: "Wala", named: /\bWala Heilmittel\b/i, kind: "anthroposophic", why: "A paper here names it as one of", says: "two manufacturers of anthroposophic medicinal products", paper: "37805577" },
  { name: "CERES Heilmittel", named: /\bCERES Heilmittel\b/i, is: "a company that makes plant tinctures", why: "A study here of a plant tincture (C-SJW-ft) calls it", says: "the manufacturer of C-SJW-ft (CERES Heilmittel AG)", paper: "40906611" },
  { name: "Ainsworths", named: /\bAinsworths?(?: Homeopathic)? Pharmacy\b/i, is: "a homeopathic pharmacy", why: "A paper here calls it", says: "Ainsworth Homeopathic Pharmacy", paper: "38092033" },
  { name: "Milligramm", named: /\bMilligramm Homeopathic Pharmacy\b/, is: "a homeopathic pharmacy", why: "A paper here calls it", says: "Milligramm Homeopathic Pharmacy", paper: "35259770" },
  { name: "Helios", named: /\bHelios (?:Homeopathic |Homoeopathic )?Pharmacy\b/, is: "a homeopathic pharmacy", why: "A paper here calls it", says: "Helios Homeopathic Pharmacy", paper: "28666463" },
  { name: "Washington Homeopathic Products", named: /\bWashington Homeopathic Products\b/, why: "A paper here on the content of homeopathic medicines says:", says: "Commercial remedies were obtained from Helios Pharmacy [24] and from Washington Homeopathic [25].", paper: "15518588", inText: true },
  { name: "Homeopathic Educational Services", named: /\bHomeopathic Educational Services\b/, is: "a company that sells homeopathic medicines", why: "The author of a paper here calls it", says: "a small company that sells homeopathic medicines and publishes books on homeopathy", paper: "40755667" },
  { name: "Riverdale Homeopathy", named: /\bRiverdale Homeopathy\b/, is: "a commercial homeopathic clinic with a shop", why: "The owner, an author of a paper here, calls it", says: "a commercial homeopathic clinic and retail supplies outlet", paper: "37672605" },
  { name: "Biosimilia", named: /\bBiosimilia\b/, is: "a company that develops homeopathic nosodes", why: "A paper here on a new homeopathic nosode says that it", says: "was developed/standardized at Biosimilia Pvt Ltd", paper: "43160666" },
  { name: "Spenglersan", named: /\bSpenglersan GmbH\b/, id: "spenglersan-gmbh", why: "Its own website offers the homeopathic medicines that it makes.", site: "https://spenglersan.de/entoxine/" },
  { name: "Rocal-Lehning", named: /\bRoch?al-Lehning\b|\b[Ll]aboratoires? Lehning\b/, why: "Its own website says that it makes homeopathic medicines.", site: "https://www.lehning.com/page/homeopathie-phytotherapie" },
  { name: "Alpen Pharma", named: /\bAlpen Pharma\b/, is: "a company that sells homeopathic medicines", why: "Its own website offers homeopathic medicines.", site: "https://alpenpharma.bg/en/products/single-remedy" },
  { name: "VSM Geneesmiddelen", named: /\bVSM Geneesmiddelen\b/, is: "a company that sells homeopathic medicines", why: "The Dutch database of medicines names it as the licence holder of homeopathic medicines.", register: "https://www.geneesmiddeleninformatiebank.nl/nl/rvg80022" },
  { name: "SIGO Homeopatia", named: /\bSIGO Homeopat(?:ia|hy)\b/i, is: "a company that makes homeopathic products for animals", why: "Its own website says that it makes homeopathic products for animals.", site: "https://sigohomeopatia.com.br/quem-somos" },
];
const pageOf = (m: Maker) => m.id ?? slug(m.name);
/** By the id of the page of an institution. */
export const REMEDY_COMPANIES: Record<string, Maker> = Object.fromEntries(MAKERS.map((m) => [pageOf(m), m]));

/** What can stand around the name of a company and says nothing more: "Laboratoires Boiron", "DHU-Arzneimittel GmbH & Co. KG". */
const FORM = /(?<!\p{L})(?:dr|willmar|deutsche|laboratoires?|laborat[oó]rios?|laborator(?:y|ies)|labs?|biologische|heilmittel|arzneimittel|geneesmiddelen|gmbh|co|kg|ag|s\.?a\.?s?|s\.?p\.?a|inc|llc|ltda?|limited|pvt|private|b\.?v|group|company|usa|france|italia)(?!\p{L})|[^\p{L}]+/giu;
/** The company that a part of an address names, when it names nothing else: "Heel GmbH" does, "Heel Pain Centre" does not. */
export const makerIn = (s: string) => MAKERS.find((m) => slug(s) === slug(m.name) || (m.named.test(s) && !s.replace(new RegExp(m.named.source, `${m.named.flags}g`), " ").replace(FORM, "")));

/** "Boiron and Heel" */
const list = (m: Maker[]) => new Intl.ListFormat("en", { type: "conjunction" }).format(m.map((x) => x.name));
/** The words for a post, and then the company within the same clause: "employees of a university, which has received support from X" says nothing of X as an employer. */
const POST = String.raw`(?:\bemploy(?:ed|ees?|ment)\b|\bworks? (?:for|at)\b|\bdirector of [\p{L} ]{3,40} (?:for|at)\b)[^,;()]*?`;
const PAID = /\b(?:funded|financed|sponsored|paid for|finanziert|gefördert)\b/i;
const employs = (m: Maker, s: string) => { const post = new RegExp(POST, "giu"); return [...s.matchAll(post)].some(({ index }) => m.named.test(s.slice(index).split(/[,;()]/)[0])); };
const NO = String.raw`\b(?:not|no|none|never|neither|nor|nothing|nobody|without)\b`, NOBODY = new RegExp(NO, "i");
/** One statement each. "Dr." does not end one, nor does a semicolon inside brackets: "(X, Germany; Y, Switzerland)". */
const sentences = (s: string | null) => (s ?? "").split(/(?<=(?<!\bDr)\.)\s+(?=\p{Lu})|;\s+(?![^()]*\))/u);

/** Words that start something else, so that a company after them is not the one the tie is with. */
const ELSE = "which|who|whose|that|while|but|however|has|have|had|is|are|was|were|used|using|about|against|for|by|on|than|competitors?";
const near = (most: number, stop: string) => `(?:(?!\\b(?:${stop})\\b)[^]){0,${most}}?`;
/** What an author can have to do with a company, in the word that the record uses for it, and how that word leads to the name. */
const TIES: [word: string | ((said: string) => string), leads: string, to: string][] = [
  ["consultancy", String.raw`\bconsult\w*`, "to|for|with|of|from"],
  ["advice", String.raw`\badvis(?:ers?|ors?|ory)\b`, "to|for|of|from"],
  ["expert work", String.raw`\bexpert(?:s|ise)?\b(?! consult)`, "to|for|of|from"],
  ["lectures", String.raw`\b(?:lectur\w+|speakers?|conferences)\b`, "to|for|of|from|by"],
  [(s) => (/^personal/i.test(s) ? "personal fees" : /fees\b/i.test(s) ? "fees" : "a fee"), String.raw`\b(?:personal )?fees?\b(?: to the authors? (?:was|were) (?:provided|paid)\b)?`, "from|by"],
  ["honoraria", String.raw`\bhonorari\w+`, "from|by"],
  [(s) => (/s$/i.test(s) ? s.toLowerCase() : `a ${s.toLowerCase()}`), String.raw`\b(?:research )?grants?\b`, "from|by"],
  [(s) => `${s.split(" ")[0].toLowerCase()} costs`, String.raw`\b(?:travel|conference) (?:expenses|costs)\b`, "from|by"],
  ["shares", String.raw`\b(?:share-?holders?|shares|stocks?|stock-?holders?)\b`, "of|in"],
  [(s) => (/^co/i.test(s) ? "co-owner" : "owner"), String.raw`\b(?:co-?)?owne?r?s?\b`, "of"],
  ["founder", String.raw`\b(?:co-?)?founders?\b`, "of"],
  ["a post there", String.raw`\b(?:position|post) of\b`, "of|at|for|with"],
  ["family ties", String.raw`\bfamil(?:y|ial)\b`, "with|to|of"],
  ["a relationship", String.raw`(?<!famil\w+ )\brelationship\b`, "with"],
];
/** It is the author who has it: not a university that they work at, nor the study. Family of a founder is not a founder. */
const OTHERS = /\b(?:which|that|whose|who) (?:has|have|had|is|are|was|were)\b|\b(?:universit\w+|institut\w+|department|hospital|foundation|cent(?:re|er)|college|clinic|study|trial|project|sponsor|journal|editors?|reviewers?)\b[^,;]*\b(?:has|have|had|received|is|are|was|were)\b|\bfamil\w+[^.;()]{0,60}$|\b(?:if|any|would|should)\b/i;
const OUTSIDE = /\boutside (?:of )?(?:the|this) (?:\w+ )?(?:work|study)\b|\b(?:unrelated|not related) to this (?:article|paper|work|study)\b|\b(?:for|on) another project\b/i;
/** After the name of a company, or after "the company". A full stop in between is that of "Co." or "Inc.", since this is asked of one sentence. */
const UNPAID = String.raw`[^;]{0,25}\b(?:did|has|have) not (?:(?:provided?|given?|contributed?|offer(?:ed)?) (?:any )?(?:financial support|funding|financing)|fund(?:ed)?|financed?|sponsor(?:ed)?)\b[^.;]{0,30}\b(?:paper|manuscript|article|publication|work|study|trial|research)\b`;
/** The words of the ties that one statement declares with a company. None when it says "no" of them, before the name or right after it. */
function tiesIn(m: Maker, statement: string): string[] {
  if (!m.named.test(statement)) return [];
  // An aside in brackets can hold a "not" of its own, about something else.
  const s = statement.replace(/\([^()]*\)/g, (x) => (NOBODY.test(x) && !m.named.test(x) ? "" : x)), name = m.named.source;
  const form = s.match(new RegExp(`\\brelationship with ${near(60, ELSE)}(?:${name})[^:;]{0,40}\\bthat includes: ([^.;]+)`, m.named.flags));
  if (form && !NOBODY.test(form[0])) return TIES.flatMap(([word, leads]) => { const w = form[1].match(new RegExp(leads, "i")); return w ? [typeof word === "string" ? word : word(w[0])] : []; });
  return TIES.flatMap(([word, leads, to]) => {
    // The word for the tie has no case of its own, while a name may have: "Heel", and not "heel".
    const cased = leads.replace(/(?<![\\\p{L}])\p{Ll}/gu, (c) => `[${c}${c.toUpperCase()}]`);
    for (const { 0: all, 1: said, index } of s.matchAll(new RegExp(`(${cased})${word === "a post there" ? near(80, "which|who") : near(70, `${ELSE.replace("|for|by", "")}|${to}`)}\\b(?:${to})\\b${near(140, ELSE)}(?:${name})`, `g${m.named.flags}`))) {
      const before = s.slice(0, index), after = s.slice(index + all.length);
      if (!NOBODY.test(before + all) && !OTHERS.test(before) && !new RegExp(`^[^,;.]*${NO}|^\\W*(?:none|nil|no)\\b`, "i").test(after)) return [typeof word === "string" ? word : word(said)];
    }
    // "A also owns X", and "X has funded the study, and A owns the company".
    const owns = typeof word !== "string" && word("") === "owner" && s.match(new RegExp(`^(?:(.*)\\b([Cc]o-?)?owns\\b ${near(40, ELSE)}(?:${name})|(?:${name})[^;]*\\bowns the company\\b)`, m.named.flags));
    return owns && !NOBODY.test(owns[0]) && !OTHERS.test(owns[1] ?? "") ? [word(owns[2] ?? "")] : [];
  });
}

const MEDICINE = String.raw`\b(?:medic\w+|remed(?:y|ies)|preparations?|globules|tablets|placebos?|verum|drugs?)\b`, GIVEN = String.raw`\b(?:donated|provided|supplied|gifted)\b`;
const BOUGHT = /\b(?:purchased|bought|obtained|procured|sourced|ordered)\b/i;
/** Named as the giver of the medicine that was studied: "medication has been provided by X", or "X, the pharmacy that has donated the medication". */
function gave(m: Maker, s: string): boolean {
  if (!m.named.test(s)) return false;
  const name = m.named.source, said = s.match(new RegExp(`${MEDICINE}[^.;]{0,40}?${GIVEN}[^.;]{0,20}?\\bby\\b ${near(40, ELSE)}(?:${name})|(?:${name})[^.;]{0,40}?${GIVEN}[^.;]{0,30}?${MEDICINE}`, m.named.flags));
  return !!said && !NOBODY.test(s.slice(0, said.index) + said[0]);
}
/** Named as where the samples came from that were studied. Whether it made the medicine too is not said there. */
const sampled = (m: Maker, s: string) => { const said = s.match(new RegExp(`\\bsamples\\b[^.;]{0,40}?\\b(?:donated|provided|supplied|made available)\\b[^.;]{0,30}?\\bby\\b ${near(40, ELSE)}(?:${m.named.source})`, m.named.flags)); return !!said && !NOBODY.test(s.slice(0, said.index) + said[0]); };

/**
 * Says that a company which makes such medicines paid for a study, gave the medicine or the samples, employs an author, is named in what an author declares, or
 * is where an author gave their address, from the paper's record alone. "Employer" only where the record says so in words, and a tie in the word
 * that the record uses. No person is named here, since the record often does not say whose tie it is. The declaration itself stands below it.
 * An address counts only when it is that company's own page here, never by a name that is like it. The same words whatever the study found.
 * Null when the record names none, which does not prove that there was none.
 */
export function remedyMakers(p: Pick<Paper, "funding" | "conflicts" | "institutions">): string | null {
  const paying = sentences(p.funding), said = sentences(p.conflicts), both = [...paying, ...said], where = new Set(p.institutions.map((i) => i.id));
  const giver = MAKERS.filter((m) => both.some((s) => gave(m, s))), lender = MAKERS.filter((m) => both.some((s) => sampled(m, s))), staff = MAKERS.filter((m) => both.some((s) => !NOBODY.test(s) && employs(m, s)));
  /** In a statement on funding the name is enough, unless it says what else the company did, or that it did not pay. */
  const funds = (m: Maker, s: string) => { const at = s.match(m.named); return !!at && !BOUGHT.test(s) && !gave(m, s) && !sampled(m, s) && !employs(m, s) && !NOBODY.test(s.slice(0, at.index)) && !new RegExp(`^[^,;.]*${NO}`, "i").test(s.slice(at.index! + at[0].length)); };
  const paid = MAKERS.filter((m) => paying.some((s) => funds(m, s)) || said.some((s) => PAID.test(s) && /\b(?:study|trial|studie|work|research|position|post)\b/i.test(s) && !NOBODY.test(s) && m.named.test(s)));
  const ties = new Map<string, [Maker[], string]>();
  /** The record says itself that the company did not pay: by its name, or as "the company" right after the statement that names it. */
  const unpaid = (m: Maker) => !paid.includes(m) && both.some((s, i) => new RegExp(`(?:${m.named.source})${UNPAID}`, m.named.flags).test(s) || (i > 0 && m.named.test(both[i - 1]) && new RegExp(`^\\W*(?:the|this) company${UNPAID}`, "i").test(s)));
  for (const m of MAKERS) {
    const found = said.map((s) => ({ words: tiesIn(m, s), outside: OUTSIDE.test(s) })).filter((x) => x.words.length), words = [...new Set(found.flatMap((x) => x.words))];
    if (!words.length) continue;
    const tie = `${words.join(", ")}${found.every((x) => x.outside) ? "; declared as outside this work" : ""}${unpaid(m) ? "; the record says that it did not fund this paper" : ""}`, key = unpaid(m) ? m.name : tie;
    ties.set(key, [[...(ties.get(key)?.[0] ?? []), m], tie]);
  }
  const tied = [...ties.values()].flatMap(([m]) => m), address = MAKERS.filter((m) => where.has(pageOf(m)) && !staff.includes(m));
  const roles = ([[paid, "is named as a funder", "are named as funders"], [giver, "is named as the giver of the medicine", "are named as givers of the medicine"], [lender, "is named as the source of the samples", "are named as sources of the samples"], [staff, "is named as the employer of an author", "are named as employers of authors"],
    ...[...ties.values()].map(([m, words]) => [m, `is named in what an author declares (${words})`, `are named in what an author declares (${words})`] as const),
    [address, "is the address that an author gave", "are the addresses that authors gave"]] as [Maker[], string, string][]).filter(([m]) => m.length);
  if (!roles.length) return null;
  const all = MAKERS.filter((m) => tied.includes(m) || roles.some(([some]) => some.includes(m))), making = all.filter((m) => !m.is), kinds = [...new Set(making.map((m) => m.kind ?? "homeopathic"))].join(" or ");
  // The names are not said again when the next thing is about the same companies.
  const facts = roles.map(([m, one, more], i) => `${i && list(m) === list(roles[i - 1][0]) ? "" : `${list(m)} `}${m.length > 1 ? more : one}`), last = facts.pop();
  const what = making.length ? [`${making.length > 1 ? "These are companies that make" : making.length < all.length ? `${making[0].name} is a company that makes` : "This is a company that makes"} ${kinds} medicines.`] : [];
  return [`${facts.length ? `${facts.join(", ")}, and ` : ""}${last}.`, ...what, ...all.filter((m) => m.is).map((m) => `${all.length > 1 ? `${m.name} is` : "This is"} ${m.is}.`)].join(" ");
}
