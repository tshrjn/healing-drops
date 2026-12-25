import type { Paper, StudyType, Summary } from "./types";

export const STUDY_TYPES: Record<StudyType, { label: string; note: string }> = {
  "systematic-review": { label: "Systematic review", note: "Pools or appraises many studies. Its strength depends on the studies it includes." },
  rct: { label: "Randomised trial", note: "Participants were allocated to groups at random. Size, blinding and dropouts still matter." },
  "clinical-trial": { label: "Clinical trial", note: "A treatment study in people, not recorded as randomised." },
  observational: { label: "Observational", note: "Follows, compares or asks people without putting them into groups at random, even where a treatment was given for the study. It cannot show that a treatment caused a change." },
  "case-report": { label: "Case report", note: "Describes one or a few patients with no comparison group. It cannot show that a treatment works." },
  laboratory: { label: "Laboratory or animal", note: "Done in cells, animals, plants or materials. Results may not carry over to people." },
  review: { label: "Review", note: "An overview of other work. The authors choose and interpret what they cover, often without a systematic search." },
  protocol: { label: "Study protocol", note: "The plan for a study. It has no results yet." },
  commentary: { label: "Commentary", note: "Editorial, letter, opinion, theory or meeting report, or a correction or retraction notice. Not a study." },
  other: { label: "Other", note: "Something else, such as a history, a method or a tool, or a paper whose source does not say what it is." },
};

const NOT_RANDOM = /\b(non|not|without|un|quasi)[-\u2010-\u2015\s]?random(i[sz]ed|i[sz]ation|ly)/g;
/** A title that says the study was not randomised settles it, even against the index's own tag. */
export const saysNotRandomised = (title: string) => title.toLowerCase().search(NOT_RANDOM) >= 0;

/** What a journal prints about a paper: a correction, a retraction notice, an expression of concern. A reply or a letter is its authors' own writing. */
export const isCorrection = (title: string) => /^\s*(?:(?:correction|corrigendum|erratum|addendum) (?:to|on|of)\b|(?:correction|corrigendum|erratum|addendum|retraction(?: note| of| notice)?|expression of concern)\s*:)/i.test(title);
/** A correction, retraction notice or reply. It is about a study, and must not carry that study's label. "Retracted article: ..." is the study itself. */
export const isNotice = (title: string) => /^\s*(reply|comment|correction|corrigendum|erratum|addendum|rebuttal) (to|on|of)\b|^\s*response to (["“'‘]|(the |a |your )?(letters?|comments?|editor)\b|drs?\b|[^:]{0,60}\bet al\b)|^\s*(authors?['’]? response to|peer review of)\b|\. comment on\b|^\s*(correction|corrigendum|erratum|addendum|retraction|retraction note|retraction of|retraction notice|expression of concern)\s*:/i.test(title);

/** Somebody who was ill, or a study of a few of them. */
const PATIENT = /\bpatients?\b|\byears?[- ]old\b|\b(?:wo)?m[ae]n\b|\b(?:girls?|boys?|child(?:ren)?|infants?|(?:fe)?males?)\b/;
/** "A case study of links between two cities" and a case of publishing ethics are about no patient, and "trials and case reports" is a paper on what others wrote. */
function noPatient(title: string, abstract: string): boolean {
  const t = title.toLowerCase();
  return (/\bcase stud(y|ies)\b/.test(t) && !/\bcase (reports?|series)\b/.test(t) && !PATIENT.test(`${t} ${abstract.toLowerCase()}`)) || /\b(?:trials?|provings?) and case reports\b/.test(t);
}
/** Words a paper uses of itself when it talks about research and did none. */
const DISCUSSES = /\bthis (?:paper|article|essay) (?:elaborates on|discusses|argues|reflects on|explores)\b/;
/** Everybody in the study was put into one of its groups by chance. A title that says "observational" does not change that. */
const RANDOM_GROUPS = /\b(?:were|was) randomi[sz]ed (?:in)?to (?:two|three|four|\d) (?:\w+ )?(?:groups|arms)\b/;

/** Subjects that are not people. Plants are here too, because they are sorted the same way. */
const ANIMAL = "(?:pig(?:let)?s?|swine|sows?|mice|mouse|murine|rats?|rodents?|hamsters?|rabbits?|dogs?|canines?|cats?|felines?|cows?|cattle|bovines?|calf|calves|heifers?|buffalo(?:es)?|sheep|ewes?|lambs?|goats?|horses?|equines?|chicks?|chickens?|broilers?|hens?|poultry|quails?|birds?|fish|tilapia|zebrafish|livestock|animals?|beagles?|penguins?|scallops?|shrimps?|artemia|snappers?|larvae|tadpoles?|frogs?|axolotls?|snakes?|pythons?|tortoises?|turtles?|lizards?|reptiles?|parrots?|ferrets?|camels?|donkeys?|monkeys?|elephants?|dolphins?|bees?|daphnia|duckweed|lemna|cress|seedlings?)";
export const PERSON = "(?:patients?|participants?|volunteers?|subjects?|people|persons?|humans?|women|men|children|infants?|adolescents?|adults?|girls|boys|students?|farmers?|veterinarians?)";
/** Animals named in a title about people. */
const NOT_ANIMAL = /\b(swine|bird|avian) (flu|influenza)\b|\bchicken ?pox\b|\bcat[- ]scratch\b|\bcow['’]?s?[- ]milk\b|\b(snake|bee)[- ]?(venoms?|bites?|poison\w*|stings?)\b|\bmonkey ?pox\b|\b(dog|cat|animal|horse|fish) (allerg\w*|dander|bites?|oil)\b/g;
const DONE_TO = "(?:received|underwent|(?:were|was) (?:\\w+ ){0,2}?(?:divided|allocated|allotted|assigned|randomi[sz]ed|distributed|enrolled|recruited|included|selected|treated|fed|given|administered|housed|infected|inoculated|immuni[sz]ed|injected|supplemented|challenged|sacrificed|euthani[sz]ed|used))";
const ANIMALS = new RegExp(`\\b${ANIMAL}\\b`, "g"), PEOPLE = new RegExp(`\\b${PERSON}\\b`, "g");
const NUMBER = "(?:\\d+|two|three|four|five|six|eight|ten|twelve|fifteen|sixteen|eighteen|twenty|thirty|forty|fifty|sixty|eighty|ninety)";
/** "Rats were divided", "40 male rats" or "thirty healthy female dogs". */
const STUDIED = new RegExp(`\\b${ANIMAL} (?:\\([^)]*\\) )?${DONE_TO}\\b|\\b${NUMBER}[- ](?:[\\w-]+ ){0,4}?${ANIMAL}\\b`);
const BENCH = /\bin[- ]vitro\b|\bcell (?:lines?|cultures?|viability)\b|\bcultured\b|\bwistar\b|\bseedlings?\b|\bbioassays?\b|\bcrystalli[sz]ation\b|\bspectra\b|\babsorbance\b|\bconductivity\b|\bminimum inhibitory\b/g;

/** What the abstract talks about, by number of mentions. A trial in people may mention mice in its background, and a rat study patients. */
function weigh(abstract: string) {
  const a = abstract.toLowerCase(), n = (re: RegExp) => a.match(re)?.length ?? 0;
  const animals = n(ANIMALS), people = n(PEOPLE);
  return { animals, people, lab: Math.max(n(BENCH), n(/\bmice\b/g)) > people, animalsStudied: animals > people && STUDIED.test(a) };
}

/**
 * Whether the study was done in animals. The index's own headings come first, then the title. The abstract alone must be
 * overwhelmingly about animals, because calling a trial in people an animal study is the worse mistake.
 */
export function inAnimals(pubTypes: string[], title: string, abstract: string, terms: string[] = []): boolean {
  if (/veterinary/i.test(pubTypes.join(" "))) return true;
  const heading = (h: string) => terms.some((t) => t.toLowerCase() === h);
  if (heading("animals") !== heading("humans")) return heading("animals");
  const t = title.toLowerCase().replace(NOT_ANIMAL, " ");
  if (t.search(PEOPLE) >= 0) return false;
  if (t.search(ANIMALS) >= 0) return true;
  const { animals, people, animalsStudied } = weigh(abstract);
  return animalsStudied && animals >= 3 && animals > people * 2;
}

/** Laboratory work on cells, chemistry or physics, as titles describe it. */
const BENCH_TITLE = /\b(in|ex)[- ](vitro|vivo)\b|\bcells?\b(?! phone)|\bmacrophages?\b|\bgene expression\b|\bnanoparticle|\bnanomaterial|\bnanostructur|spectroscop|spectrometr|chromatograph|\bhp[tl]lc\b|\bnmr\b|nuclear magnetic|solvatochrom|physico-?chemical|fluorometric|voltammetr|screen-printed|histochemi|crystalli|\bdroplets?\b|triturat|bioassay|ultra-?dilut|cytotoxic|apopto|anti-?(biofilm|microbial activit)|antioxidant potential|nosodes? sourced|pharmacophore|potentised water|electric(al)? (field|propert)/;

/** What an abstract says its own study is. "This randomised trial" counts. "Randomised trials are needed" and a trial still planned do not. */
function statedDesign(a: string): StudyType | null {
  if (/\bstudy protocol\b|\bwill be (randomi[sz]ed|recruited|enrolled|included|assigned|allocated|conducted)\b|\btrial (will|would)\b/.test(a)) return "protocol";
  if (/(^|[.:;)] ?)(design )?(it was )?(this|the present|the current|present|an?)\b[^.]{0,90}\brandomi[sz]ed\b[^.]{0,90}\b(trial|study|design)\b/.test(a) && !/\brandomi[sz]ed[^.]{0,60}\b(is|are) (needed|required|warranted)/.test(a)) return "rct";
  if (/\bqualitative (study|interview|inquiry|research study|approach|case study)|\b(semi-?structured|in-depth|structured|telephone|personal|person) interviews\b|\bwere (interviewed|surveyed)\b|\bfocus groups?\b/.test(a)) return "observational";
  if (/\bthis (?:[\w-]+ ){0,3}case (series|report|study)\b|\bseries of \w+ (cases|patients)\b/.test(a)) return "case-report";
  if (/\b(postal|online|telephone|national|population|social|interview|item|self-report|anonymous) surveys?\b|\bsurveys? (was|were) (sent|mailed|distributed|conducted|completed)\b|\bretrospective (study|analysis|cohort|review|chart)|\bclaims data\b|\brespondents\b/.test(a)) return "observational";
  return null;
}

/** A title that names one of these followed people and assigned no treatment, even if the index calls the paper a trial and the title says "open-label". */
const WATCHES = /\bobservational (cohort |pilot )?study\b|(?<!\b(?:birth|inception) )\bcohort study\b/;
const WAS_RANDOMISED = /(were|was) randomi[sz]ed|randomly (assigned|allocated)/;

export function classifyStudy(pubTypes: string[], title: string, abstract: string, terms: string[] = []): StudyType {
  const pt = pubTypes.join(" | ").toLowerCase();
  // "Non-randomised" must never read as "randomised".
  const t = title.toLowerCase().replace(NOT_RANDOM, " ");
  const a = abstract.toLowerCase().replace(NOT_RANDOM, " ");
  if (isNotice(title)) return "commentary";
  // A protocol has no results yet, so it is never shown as the review or trial it plans.
  if (/protocol/.test(pt) || /(?<!\b(management|treatment|care|dosing) )\bprotocol (for|of)\b|\b(study|trial|review|research) protocol\b|\bprotocol template\b|\brationale,? (and )?design\b|\bdesign and methods\b/.test(t)) return "protocol";
  if (/systematic review|meta-analysis/.test(pt) || /systematic review|meta-?analys/.test(t)) return "systematic-review";
  if (/editorial|comment|letter|news|erratum/.test(pt) || /letter to the editor|editorial/.test(t)) return "commentary";
  // The trial labels are for studies in people.
  const animals = inAnimals(pubTypes, title, abstract, terms);
  if (!saysNotRandomised(title)) {
    // Several trials in a title means a paper about trials, not a trial.
    if (/randomi[sz]ed controlled trial/.test(pt) || /randomi[sz]ed(?!.{0,40}\b(trials|studies)\b)|\brct\b/.test(t)) return animals ? "laboratory" : "rct";
  }
  if (RANDOM_GROUPS.test(a) && t.search(PEOPLE) < 0 && !animals && a.search(PEOPLE) >= 0 && !saysNotRandomised(title) && /\bobservational\b/.test(t)) return "rct";
  if (!noPatient(title, abstract) && (/case reports?/.test(pt) || /\bcase (report|series|stud(y|ies))\b|: a case\b|\bseries of \w+ (cases|patients)\b|^(two|three|four|five) cases\b/.test(t))) return animals ? "laboratory" : "case-report";
  if (/\bdelphi (study|survey|consensus|technique)\b/.test(t)) return "observational";
  if (/\b(hypothetical|theoretical) model\b/.test(t)) return "commentary";
  // A paper that discusses trials as a method is not one.
  const discusses = /^the (?:[\w-]+ ){1,3}trial(:| as\b)|\btrials?: an explanation\b/.test(t);
  if (WATCHES.test(t)) return "observational";
  if (discusses && !/clinical trial/.test(pt)) return "other";
  if (/clinical trial/.test(pt) || /open-label|(clinical|controlled|pilot) trial\b|single-(arm|group)|(?<!non[-\s]?)\binterventional (study|trial)\b/.test(t)) return animals ? "laboratory" : !saysNotRandomised(title) && (WAS_RANDOMISED.test(a) || statedDesign(a) === "rct") ? "rct" : "clinical-trial";
  if (/\breview\b/.test(pt) || /\breview\b|overview/.test(t)) return "review";
  if (/observational study/.test(pt) || /observational|cohort|cross-sectional|survey(?! of the (?:work|literature|evidence))|retrospective|prevalence|questionnaire|\bqualitative\b|\binterviews?\b/.test(t)) return "observational";
  if ((BENCH_TITLE.test(t) && t.search(PEOPLE) < 0 && !/\b(theory|hypothes[ie]s|model of homeopathy|role of)\b/.test(t)) || /\bmice\b|\bmouse\b|\brats?\b|\bseedlings?\b|\bzebrafish\b|\bduckweed\b/.test(t)) return "laboratory";
  const { lab, animalsStudied } = weigh(abstract);
  if (WAS_RANDOMISED.test(a)) return animals || animalsStudied || lab ? "laboratory" : "rct";
  const review = a.match(/\bthis (?:[\w-]+ ){0,2}review\b|\bliterature review (?:was|has been)\b/)?.[0];
  if (review) return /systematic/.test(review) ? "systematic-review" : "review";
  const stated = statedDesign(a);
  if (stated === "rct") return animals || animalsStudied || lab ? "laboratory" : "rct";
  if (stated === "case-report" && (animals || animalsStudied)) return "laboratory";
  if (stated) return stated;
  if (DISCUSSES.test(a)) return "other";
  if (/cross-sectional|observational study|cohort study|questionnaire/.test(a)) return "observational";
  // A title about animals is not enough here: it may be an opinion piece or a review.
  if (lab || (animals && animalsStudied)) return "laboratory";
  return "other";
}

/**
 * Reads a stored label again. The index's own tags are not kept in the file, so a label they gave is changed only where the
 * title or abstract plainly contradicts it. "Other" means the index said nothing useful, so the text decides afresh.
 */
export function recheckStudy(stored: StudyType, title: string, abstract: string): StudyType {
  const now = classifyStudy([], title, abstract);
  if (stored === "other") return now;
  if (isNotice(title)) return "commentary";
  if (stored === "rct" && saysNotRandomised(title)) return now;
  if (stored === "rct" || stored === "clinical-trial") {
    if (inAnimals([], title, abstract)) return "laboratory";
    if (stored === "clinical-trial" && (/\bobservational\b/i.test(title) || WATCHES.test(title.toLowerCase()))) return recheckStudy("observational", title, abstract);
  }
  if (stored === "case-report" && (inAnimals([], title, abstract) || noPatient(title, abstract))) return now;
  // Random groups, laboratory work, or a paper on methods that studied nobody.
  if (stored === "observational" && (now === "rct" ? RANDOM_GROUPS.test(abstract.toLowerCase()) : now === "laboratory" ? BENCH_TITLE.test(title.toLowerCase()) : now === "other" && DISCUSSES.test(abstract.toLowerCase()))) return now;
  if ((stored === "review" && /\bdelphi (study|survey)\b/i.test(title)) || (stored === "laboratory" && now === "commentary")) return now;
  return stored;
}

const fold = (s: string) => s.toLowerCase().replace(/œ/g, "oe").normalize("NFKD").replace(/\p{M}/gu, "");
/** Homeopathy, homoeopathic, homéopathie, Homöopathie, omeopatia and so on. */
const NAMED = /omeopat|omoeopat|omoopat/;
/** Chemists say "homeopathic" for a trace of catalyst, and some fracture papers for traction along the limb. Neither is homeopathy. */
export const otherMeaning = (title: string) => /\bpalladium\b|\bcataly|\bligand-free\b|\btraction\b|\bfracture reduction\b|\bankle dislocation\b/i.test(title);
/** Titles that name a homeopathic preparation or method without the word itself, such as "Stannum metallicum 30x". */
const PRACTICE = /\bnosodes?\b|\bpotenti[sz]ed\b|\b(ultra-?|high(ly)?[- ])dilut|\b(6|12|30|200|1000)c\b|\b(3|6|8|12|30|200)x\b|\b\d{1,4} ?(ch|dh)\b|\brepertor(y|ies|i[sz]ation)\b(?! grid)/;

/** Remedy names. They are also used outside homeopathy, so they count only next to a homeopathy keyword. */
const REMEDY = /\barnica\b|oscillococcin|influenzinum|biotherapic|\bcanova\b|\bars[a-z]+ (album|iodatum)\b|um metallicum\b|tarantula cubensis|phenacetinum|lycopodium|\blow[- ]dilut|ultra-?low dose|\d+ ?c\b/;

/**
 * Whether a paper is about homeopathy or only mentions it in the abstract. It reads the title, the journal name and the index's
 * keywords and subject headings. Indexers also tag general papers on complementary medicine, so a keyword counts only if the
 * abstract, when there is one, names homeopathy too, or the title names a remedy. What the paper found is never an input, so a null result cannot be left out by it.
 */
export function aboutHomeopathy(title: string, journal: string, terms: string[] = [], abstract = ""): boolean {
  if (otherMeaning(title)) return false;
  if (NAMED.test(fold(`${title} | ${journal}`)) || PRACTICE.test(fold(title))) return true;
  return NAMED.test(fold(terms.join(" | "))) && (!abstract || NAMED.test(fold(abstract)) || REMEDY.test(fold(title)));
}

type TopicDef = { id: string; name: string; group: "Condition" | "Field"; blurb: string; re: RegExp };

export const TOPICS: TopicDef[] = [
  { id: "respiratory-allergy", name: "Respiratory & allergy", group: "Condition", blurb: "Asthma, rhinitis, coughs, colds and influenza.", re: /asthma|rhinit|allerg|respirat|influenza|bronch|cough|sinus|common cold|tonsil|covid|sars-cov|pneumon/i },
  { id: "skin", name: "Skin", group: "Condition", blurb: "Eczema, psoriasis, warts, acne and other skin conditions.", re: /eczema|dermat|psoria|\bwarts?\b|\bacne\b|urticaria|vitiligo|\bskin\b|lichen|alopecia|wound/i },
  { id: "mental-health-sleep", name: "Mental health & sleep", group: "Condition", blurb: "Anxiety, depression, ADHD, insomnia and stress.", re: /anxi|depress|insomnia|\bsleep|\badhd\b|attention deficit|autis|stress disorder|mental health|psychiatr|bruxism/i },
  { id: "womens-health", name: "Women's health", group: "Condition", blurb: "Menopause, menstrual conditions, fertility, pregnancy and birth.", re: /menopaus|menstru|dysmenorr|polycystic|\bpcos\b|pregnan|labou?r pain|childbirth|gyn(a)?ecolog|endometri|breast ?feeding|lactation|infertil|fibroid|leucorr|vagin/i },
  { id: "child-health", name: "Child health", group: "Condition", blurb: "Studies in infants, children and adolescents.", re: /\bchild|p(a)?ediatric|infant|adolescen|neonat|teething|otitis/i },
  { id: "pain-musculoskeletal", name: "Pain & musculoskeletal", group: "Condition", blurb: "Arthritis, back pain, headache, injury and recovery after surgery.", re: /arthrit|\bpain\b|fibromyalg|migraine|headache|musculoskelet|osteo|sprain|\bback\b|arnica|spondyl|gout|sciatica|tendin/i },
  { id: "digestive", name: "Digestive", group: "Condition", blurb: "Irritable bowel, diarrhoea, reflux, liver and haemorrhoids.", re: /irritable bowel|diarrh|gastr|h(a)?emorrhoid|constipat|colitis|dyspeps|hepat|\bliver\b|bowel|anal fissure/i },
  { id: "cancer-care", name: "Cancer & supportive care", group: "Condition", blurb: "Cancer research and care alongside cancer treatment.", re: /cancer|oncolog|tumou?r|carcinom|chemotherap|radiotherap|leuk(a)?emi|melanom|neoplasm/i },
  { id: "metabolic-heart", name: "Metabolic & heart", group: "Condition", blurb: "Diabetes, thyroid, blood pressure, weight and kidney health.", re: /diabet|hypertens|thyroid|obes|cardio|cholesterol|lipid|uric acid|kidney|renal|urolith/i },
  { id: "infection", name: "Infection", group: "Condition", blurb: "Bacterial, viral, fungal and parasitic disease.", re: /infecti|bacteri|antimicrob|antibiotic|\bvir(us|al)\b|malaria|candida|fung|parasit|dengue|tubercul|sepsis|leishman|chikungunya|epidemic/i },
  { id: "basic-research", name: "Basic research", group: "Field", blurb: "High dilutions, physics, chemistry and laboratory models.", re: /high(ly)? dilut|ultra-?(high )?dilut|ultra-?low dose|potenti[sz]|potenc(y|ies)|nanopartic|spectroscop|in vitro|hormesis|succuss|water structure|solvatochrom/i },
  { id: "remedies-provings", name: "Remedies & provings", group: "Field", blurb: "Materia medica, pathogenetic trials, repertory and prescribing.", re: /proving|pathogenetic trial|materia medica|repertor|individuali[sz]ed|constitutional|homeopathic medicine|nosode|prognostic factor/i },
  { id: "veterinary-plants", name: "Animals & plants", group: "Field", blurb: "Veterinary use, livestock and agriculture.", re: /veterinar|livestock|\bcattle\b|\bcows?\b|\bdogs?\b|\bpigs?\b|poultry|mastitis|\bplants?\b growth|agricultur|\bcrops?\b|seedling|\bfish\b|organic farm/i },
  { id: "safety-quality", name: "Safety & quality", group: "Field", blurb: "Adverse events, product quality, toxicity and regulation.", re: /adverse|safety|toxic|poison|contamin|quality control|pharmacovigil|regulat|side effect|standardi[sz]ation/i },
  { id: "evidence-debate", name: "Evidence & debate", group: "Field", blurb: "Critical appraisal, research methods, placebo and scepticism.", re: /placebo (effect|response)|critical apprais|scepti|skepti|pseudosc|misinformation|risk of bias|quality of evidence|reporting quality|controvers|plausib|ethic|research method/i },
  { id: "use-education-history", name: "Use, education & history", group: "Field", blurb: "Who uses it, how it is taught, policy and history.", re: /prevalence|attitude|perception|utili[sz]ation|\bsurvey|education|student|histor|hahnemann|policy|health system|integrative|complementary and alternative|traditional medicine/i },
];

export const TOPIC_BY_ID = new Map(TOPICS.map((t) => [t.id, t]));

const CHILD = /\bchild(?!birth|[- ]?bearing)|p(a)?ediatric|\binfan(t|cy)|adolescen|neonat|newborn|teething|\botitis\b|\b(boys?|girls?|teenage(rs?)?|toddlers?|bab(y|ies))\b/gi;
/** "An 11-year-old girl", "aged 5 to 75 years", "6-60 years", "patients of all ages". */
const YOUNG = /\b(?:[1-9]|1[0-7])[- ]year[- ]old|\bage[ds]?:? (?:between |from |range,? |of )*(?:[1-9]|1[0-5]) ?(?:-|–|to|and|years|months)|[(\s](?:[1-9]|1[0-5]) ?(?:-|–|to) ?\d+ (?:years|y)\b|\b\d{1,2} ?mo(?:nths?)? (?:to|-|–)|\b(?:all ages|all age groups)\b/i;
/**
 * Whether a paper is about children, as far as its own words go. Indexers add "Adolescent" to most studies of adults, because it
 * covers people of 18, so their heading alone does not put a paper under child health. One passing mention does not either.
 */
export function aboutChildren(title: string, abstract: string): boolean {
  // "Women of reproductive age (12-45 years)" says who can have a condition, not who was studied.
  const own = `${title} ${abstract}`.replace(/\breproductive[- ]aged? (?:women )?\([^)]*\)/gi, "");
  return title.search(CHILD) >= 0 || YOUNG.test(own) || (abstract.match(CHILD)?.length ?? 0) > 1;
}

/** Takes the child-health topic off a paper that is not about children. If that was the only one, the abstract decides. */
export function recheckTopics(topics: string[], title: string, abstract: string): string[] {
  if (!topics.includes("child-health") || aboutChildren(title, abstract)) return topics;
  const rest = topics.filter((t) => t !== "child-health");
  return rest.length ? rest : TOPICS.filter((t) => t.id !== "child-health" && t.re.test(`${title} ; ${abstract}`)).map((t) => t.id).slice(0, 4);
}

/** Title, keywords and MeSH decide the topics. The abstract is used only when they say nothing. */
export function classifyTopics(title: string, terms: string[], abstract: string): string[] {
  // Every paper is indexed under homeopathy itself, so those headings carry no information.
  const head = [title, ...terms.filter((t) => !/^(homeopathy|homoeopathy|complementary therapies|humans?|animals|materia medica)$/i.test(t))].join(" ; ");
  const hit = (s: string) => TOPICS.filter((t) => t.re.test(s)).map((t) => t.id);
  const main = hit(head);
  return recheckTopics((main.length ? main : hit(abstract)).slice(0, 4), title, abstract);
}

export type Outcome = Exclude<Summary["reportedResult"], "not-applicable">;
/** What the authors report, in their terms. Never a verdict by this site. */
export const OUTCOMES: Record<Outcome, { label: string; short: string }> = {
  "favours-homeopathy": { label: "Authors report a benefit", short: "A benefit" },
  "no-difference": { label: "Authors report no difference", short: "No difference" },
  mixed: { label: "Authors report mixed results", short: "Mixed results" },
  "favours-comparator": { label: "Authors report the comparison did better", short: "The comparison did better" },
  unclear: { label: "Result unclear", short: "Unclear" },
};
/** The paper was retracted, or another report of the same trial was. No list puts such a paper forward, no label repeats its result or says how well it was done, and it takes no stars. */
export const underRetraction = (p: { isRetracted: boolean; retractedTrial?: unknown }) => p.isRetracted || !!p.retractedTrial;

/** A study that can compare a treatment with something else, and that nothing speaks against. */
const comparable = (p: Paper) => !underRetraction(p) && p.aboutHomeopathy && (p.studyType === "rct" || p.studyType === "systematic-review") && !noComparison(p);
/** The second model left a doubt about the result label of the summary. */
const disputed = (s: Summary) => !!s.check?.notes.some((n) => /^result label\b/i.test(n));
/** A result label that would be shown, had the check not left a doubt about it. */
export const resultDisputed = (p: Paper) => comparable(p) && !!p.summary && disputed(p.summary);
/**
 * What the authors report is labelled only where a study can compare a treatment with something else: randomised trials and systematic
 * reviews on homeopathy, with a comparison group, not retracted, and with a summary that a second model has checked and whose label
 * it did not question. On any other paper the label would read as a verdict that the study cannot give.
 */
export const resultOf = (p: Paper): Outcome | null =>
  !p.summary?.check || !comparable(p) || disputed(p.summary) || p.summary.reportedResult === "not-applicable" ? null : p.summary.reportedResult;

/** What sets a randomised trial apart from a double-blind one against placebo. It says nothing about the result, and stands beside every result alike. */
export type Caveat = "open" | "single" | "no-placebo" | "unstated";
export const CAVEATS: Record<Caveat, { label: string; note: string }> = {
  open: { label: "Open label", note: "People knew which treatment they were given" },
  single: { label: "Single-blind", note: "Only one side did not know who was given what, such as the patients or those who judged the result" },
  "no-placebo": { label: "No placebo", note: "Compared with another treatment, or with none, and not with a dummy that looks the same" },
  unstated: { label: "Blinding not stated", note: "What we hold of the paper does not say who knew which treatment was given" },
};
const FULLY = /\b(double|triple|quadruple)[- ]?(blind|mask)|\b(participants?|patients?|subjects?)\b[^.;]{0,30}\b(and|,) (practitioners?|investigators?|homeopaths?|physicians?|doctors?|clinicians?)\b[^.;]{0,30}\bblind|\bblinded: participants, investigators\b/i;
const OPENLY = /\bopen[- ]label|\b(non|not|un)[- ]?(blind|mask)|(^|\| )open\b|\bno blinding\b/i;
/** All that apply: how far it was blinded first, then what it was compared with. */
export function caveatsOf(p: Paper): Caveat[] {
  if (p.studyType !== "rct" || p.isRetracted || noComparison(p)) return [];
  // Without a summary only the title and the abstract can say it, or the title alone. What they leave out may still be in the paper, so no caveat says that it was not done.
  const s = p.summary, own = [p.title, ...p.abstract.map((x) => x.text)].join(" ");
  const how = s ? `${s.blinding ?? ""} | ${s.studyDesign}` : own, against = s ? `${s.control ?? ""} | ${/\bplacebo-controlled\b/i.exec(s.studyDesign)?.[0] ?? ""}` : own;
  const blinding = FULLY.test(how) ? [] : OPENLY.test(how) ? ["open" as const] : /\b(single|observer|assessor|investigator|partly|partial)|\bblind/i.test(how) ? ["single" as const] : ["unstated" as const];
  return [...blinding, ...(s && !/\b(placebo|sham|dummy)\b/i.test(against.replace(/\b(no|without( a)?) (placebo|sham)\b[^;,.)]*/gi, "")) ? ["no-placebo" as const] : [])];
}
/** Of a card. Those made before all caveats were kept hold only the first. */
export const caveatsIn = (p: { caveats?: Caveat[]; caveat?: Caveat }): Caveat[] => p.caveats ?? (p.caveat ? [p.caveat] : []);
/** What a study was set against, in the words of a drawing. Null when we do not know. */
/** "No homeopathic intervention" is what the other group had. "No comparison group" and "No placebo" say that there was none, or of what kind. */
const UNTREATED = /^\s*no (?!compar|control|placebo|randomi|non-)(?:[\w-]+ ){0,4}(?:intervention|treatment|therapy|medicine|intake|dispensing|additives?|complex|supplement)\b(?! compar)/i;
export type Against = "blind-placebo" | "blind" | "placebo" | "group";
export function againstOf(p: Paper): Against | null {
  const c = p.summary?.control ?? "";
  if (underRetraction(p) || noComparison(p) || !["rct", "clinical-trial", "observational", "laboratory"].includes(p.studyType)) return null;
  if (p.studyType === "rct" && !caveatsOf(p).length) return p.summary ? "blind-placebo" : "blind";
  return !c || (/^\s*(no|none|not|without|uncontrolled)\b/i.test(c) && !UNTREATED.test(c)) ? null : /^\s*([\w-]+ ){0,2}(placebo|sham|dummy)\b/i.test(c) ? "placebo" : "group";
}

const COUNTS = "one two three four five six seven eight nine ten eleven twelve".split(" ");
const COUNTED = new RegExp(`\\b(\\d[\\d,]*|${COUNTS.join("|")}) (?:(?!(?:and|in|of|on|with|from|patients|participants|people|women|men|children|phase)\\b)[\\w-]+ ){0,4}?(systematic reviews?|meta-analyses|studies|study|trials?|articles?|papers?|publications?|surveys?|reviews?|reports?|experiments?)\\b(?! (?:were |was )?(?:found|identified|screened|retrieved))`, "i");
/** How many studies a systematic review took in, with its own word for them, when the summary's sample says it. */
export function pooled(p: Paper): { n: number; of: string } | null {
  const said = p.studyType === "systematic-review" && !p.isRetracted ? p.summary?.sampleSize : null, m = said && !/^(total )?not (stated|applicable)/i.test(said) ? said.match(COUNTED) : null;
  if (!m) return null;
  const n = COUNTS.indexOf(m[1].toLowerCase()) + 1 || Number(m[1].replaceAll(",", ""));
  return { n, of: m[2].toLowerCase().replace(/^systematic /, "") };
}

/** Everybody had the same treatment, in a trial or in a "randomised study" whose groups were kinds of patients. */
const uncontrolled = (type: StudyType, alone: boolean) => alone && (type === "clinical-trial" || type === "rct");
/** A study type in the words a reader sees. A treatment study in which everybody had the same treatment is not called a trial. */
export const studyNote = (type: StudyType, alone: boolean) => (uncontrolled(type, alone) ? "A treatment study in people in which nobody had a different treatment, or none. It cannot show that the treatment caused a change." : STUDY_TYPES[type].note);
export const studyLabel = (type: StudyType, alone: boolean) => (uncontrolled(type, alone) ? "Uncontrolled study" : STUDY_TYPES[type].label);
type Design = { studyType: StudyType; alone: boolean; caveats?: Caveat[]; caveat?: Caveat; isRetracted: boolean; retractedTrial?: unknown };
/** The same in plain text, for places without labels: "Randomised trial", "open label". */
export const designWords = (p: Design): string[] => [studyLabel(p.studyType, p.alone), ...caveatsIn(p).map((c) => CAVEATS[c].label.toLowerCase()), ...(p.alone ? ["no comparison group"] : [])];
/** Whether the study type is drawn without its colour, so that it does not look like a double-blind trial against placebo, or a paper to rely on. */
export const isPlain = (p: Design) => caveatsIn(p).length > 0 || uncontrolled(p.studyType, p.alone) || underRetraction(p);

const ALONE = /\b(single[- ]arm|one[- ]arm|uncontrolled (study|trial|pilot|cohort|observational|clinical|open)|(no|without an?|without any|lack of an?|absence of an?) (control|comparison|comparator)( group| arm)?s?\b)/i;
/** "No treatment" is not here: people who went untreated are a comparison group. */
const NONE = /^\s*(none\b|uncontrolled|not controlled|single[- ]arm|(no|without|without any|without a) (separate |untreated |parallel |concurrent )?(comparison|comparator|control))/i;
/** "No placebo or untreated comparison group described; ... both received homeopathy" */
const ALIKE = /^\s*no (?:[\w-]+ ){0,4}(?:comparison|control) (?:group|arm)s?\b[^.]*\b(?:both|all)\b[^.]*\b(?:received|were given|had)\b/i;
/** The groups of a randomised study are often compared with each other without a placebo. */
const EACH_OTHER = /\bcompared\b|\bversus\b|\bvs\b|\beach other\b/i;
/** Everybody was given homeopathy, and earlier or later cases do not change that. */
const ALL_TREATED = /^\s*no (non-homeopath(y|ic)|placebo or untreated) (comparison|comparator|control)/i;
/** Everybody had homeopathy, in groups that differ in who was in them and not in what they were given. */
const NOBODY_WITHOUT = /^\s*no group without homeopathy\b/i, DIFFER = /each other|regimen|remed|potenc|dose/i;
/** "No clear untreated comparison group is described, so ...", among the limits of a study whose comparison is not stated. */
const UNCLEAR = /^\s*(?:no|without an?y?) (?:clear |separate |concurrent |untreated |described )*(?:comparison|control) group\b/i;
/** Asks, counts or describes, or works on a method. A warning that it compares nobody would say nothing about it, and would weaken the warning where a treatment was tried. */
const ASKS = /\b(?:surveys?|questionnaires?|interviews?|qualitative|focus groups?|delphi|cross-sectional|validation|validity|psychometric|instrument|tool|checklist|guidelines?|repertor\w+|algorithms?|methodological|method development|theoretical|narrative review|(?:content|discourse|text) analysis|analysis of (?:newspaper|historical)|text-mining|bibliometric|patent|websites?|gis mapping|prescribing data|claims data|document review)\b/i;
/** Even so, people were treated and seen again. */
const FOLLOWED = /\b(?:before[- ]and[- ]after|pre-?post|single-arm|(?:case|patient) series|uncontrolled|follow-?up (?:questionnaires?|stud(?:y|ies))|outcomes? survey)\b/i;
/** Or they were asked how the treatment had gone. The words in a paper that tests a questionnaire are about the questionnaire. */
const JUDGED = /\b(?:improv\w+|satisf\w+|self-rated)\b/i, TESTS_ITSELF = /\b(?:validation|validity|psychometric)\b/i;
const triesTreatment = ({ title, summary: s }: Paper) => !s || !ASKS.test(s.studyDesign) || FOLLOWED.test(s.studyDesign) || (!TESTS_ITSELF.test(s.studyDesign) && JUDGED.test(`${title} ${s.tldr}`));
/** True when people were treated and nobody was treated differently, so the change cannot be put down to the treatment. Never true of a survey, an interview study or a paper on a method. */
export function noComparison(p: Paper): boolean {
  if (p.isRetracted) return false;
  if (p.studyType === "case-report") return true;
  if (p.studyType === "rct") {
    const c = p.summary?.control ?? "";
    return NOBODY_WITHOUT.test(c) ? !DIFFER.test(c) : (NONE.test(c) || ALIKE.test(c)) && !EACH_OTHER.test(c);
  }
  if (!["clinical-trial", "observational", "other"].includes(p.studyType)) return false;
  if (p.studyType !== "clinical-trial" && !triesTreatment(p)) return false;
  if (p.summary?.control) return NONE.test(p.summary.control) || ALL_TREATED.test(p.summary.control) || (NOBODY_WITHOUT.test(p.summary.control) && !DIFFER.test(p.summary.control));
  return p.studyType !== "other" && (!!p.summary?.limitations.some((l) => UNCLEAR.test(l)) || ALONE.test([p.title, ...p.abstract.map((s) => s.text)].join(" ")));
}
