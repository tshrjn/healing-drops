/** Normalises the many spellings of Creative Commons licences to one form, or null if it is not one. */
export function normalizeLicense(raw: string | null | undefined): string | null {
  const s = (raw ?? "").toLowerCase().replace(/[_/]+/g, "-").replace(/\s+/g, "-");
  if (/cc-?0|publicdomain|public-domain/.test(s)) return "CC0";
  const m = s.match(/(?:cc-|licenses-)(by(?:-(?:nc|nd|sa))*)/);
  return m ? `CC ${m[1].toUpperCase()}` : null;
}

/**
 * This site belongs to a clinic, so NonCommercial (NC) material is never reproduced here.
 * Figures are cropped into cards, which NoDerivatives (ND) does not clearly allow.
 */
export const canShowFigure = (l: string | null) => l === "CC0" || l === "CC BY" || l === "CC BY-SA";
export const canShowPdf = (l: string | null) => canShowFigure(l) || l === "CC BY-ND";
/** Every Creative Commons licence lets anyone read the paper, whatever the index says. */
export const isOpen = (l: string | null) => !!l && /^CC/.test(l);
