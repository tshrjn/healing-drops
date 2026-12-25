import type { Figure, Paper } from "./types";

/** Words that name a drawing or a chart. A figure is shown only when its caption says it is one. */
const DRAWN = /\bflow ?-?(chart|diagram|sheet)|\bflow of\b|\bdiagram|\b(pie|bar|line) (chart|graph)|\bcharts?\b|\bgraphs?\b|\bplots?\b|box ?plot|\bcurves?\b|histogram|schema(tic)?\b|\bprisma\b|\bconsort\b|(study|trial|experimental) design|\bdesign of\b|overview of|framework|process of|distribution|frequenc|percentage|proportion|prevalence|\bmeans?\b|median|confidence interval|error bars|standard (deviation|error)|odds ratio|\b(rate|level|score|number|expression|effect)s? (of|on|and)\b|match rates|spectr(um|a)|chromatogram|voltammogram|dendrogram|simulation|\bmodel\b|timeline|search strategy|study (progression|selection)|data selection|cell viability|propensity|review process|development of|usage of/i;
const BORROWED = /permission|copyright|©|reproduced|courtesy|reprinted|(adapted|modified|redrawn|taken|obtained|comes?|image|figure|picture|photo|map) from|\bsource\s*:|\bcredits?\s*:|wikimedia|wikipedia|shutterstock|istock|getty|biorender|public domain|non-original data/i;
const CLINICAL = /photograph|\bphotos?\b|\bpatient('s)? (with|showing|before|after)|\blesions?\b|before (and|&) after|(before|after) treatment|(day|week|month) \d+ of treatment|clinical (picture|image|presentation|appearance|photo)|appearance of|wound|o?edema\b|swelling|swollen|necro(sis|tic)|biops|histo(patho)?log|histochem|h(a)?ematoxylin|\bulcers?\b|\brash|blister|erythema|eruption|papill?oma|verruc|pustul|plaques? (with|on)|gangren|abscess|\bcysts?\b|cystic|sclera|icter|jaundice|bleeding|h(a)?emorrhage|\bscars?\b|dermis|epiderm|tissue (section|architecture)|post-?mortem|autopsy|\bx-?rays?\b|radiograph|\b(ct|mri) scan|tomograph(y|ic) (image|scan)|endoscop|discharging|microscop|micrograph|metasta(tic|sis)|(ct|dimensional) reconstruction/i;
const PEOPLE_OR_GOODS = /portrait|vaccinating|\bdr\.? [A-Z]|artwork|drawing by|hand-?writ|\bkit\b|available as|packag|logo\b|screenshot|^\s*page \d+|geographic|\bmap (of|show)|\bmaps?\b/i;
const CASES = /\bcase (report|series|study|studies)\b|\b(a|the|two|three|four) (\w+ )?cases? of\b|\bseries of\b|clinical image/i;

/**
 * Whether a figure may stand beside a paper on this site. The article's licence covers only what its authors made, and a picture
 * of someone's body does not belong on a list of papers whatever the licence says. When in doubt the answer is no: a drawn cover takes its place.
 */
export function canUseFigure(caption: string, p: Pick<Paper, "studyType" | "title" | "isRetracted">): boolean {
  if (p.isRetracted || p.studyType === "case-report" || CASES.test(p.title)) return false;
  return DRAWN.test(caption) && ![BORROWED, CLINICAL, PEOPLE_OR_GOODS].some((re) => re.test(caption));
}

/** Charts of how studies or people were chosen. They are mostly boxes with small words, which nobody can read at the size of a card. */
const CHOSEN = /\bflow ?-?(chart|diagram|sheet)|\bflow of\b|\bprisma\b|\bconsort\b|\bsearch strategy|\b(study|data) (selection|progression)|\breview process|\b(selection|screening|inclusion|exclusion|enrol?lment|sampling|identification) (process|procedures?|of (the |all |overall |eligible |included )*(stud(y|ies)|patients?|participants?|papers?|articles?|records?|publications?|literature|trials?|reports?))\b/i;
/** The one for a card: the first that shows something else, or none. It never looks at what a figure says about the result. */
export const cardFigure = (p: Paper): Figure | null => figuresOf(p).find((f) => !CHOSEN.test(f.caption)) ?? null;

export const figuresOf = (p: Paper): Figure[] => (p.figure ? [p.figure, ...(p.moreFigures ?? [])] : []);
