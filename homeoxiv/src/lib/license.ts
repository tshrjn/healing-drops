/** Normalises the many spellings of Creative Commons licences to one form, or null if it is not one. */
export function normalizeLicense(raw: string | null | undefined): string | null {
  const s = (raw ?? "").toLowerCase().replace(/[_/]+/g, "-").replace(/\s+/g, "-");
  // Many papers under CC BY add that CC0 applies to their data, so CC0 is read last.
  const m = s.match(/(?:cc-|licenses-)(by(?:-(?:nc|nd|sa))*)/);
  if (m) return `CC ${m[1].toUpperCase()}`;
  // The Public Domain Mark (publicdomain/mark) says only that someone believes no copyright is left. Nobody gives a right with it, so it is not CC0.
  return /(?:^|[^a-z0-9])cc-?(?:0|zero)(?![0-9])|publicdomain-zero/.test(s) ? "CC0" : null;
}

/**
 * This site belongs to a clinic, so NonCommercial (NC) material is never reproduced here.
 * Figures are cropped into cards, which NoDerivatives (ND) does not clearly allow.
 */
export const canShowFigure = (l: string | null) => l === "CC0" || l === "CC BY" || l === "CC BY-SA";
export const canShowPdf = (l: string | null) => canShowFigure(l) || l === "CC BY-ND";
/** Every Creative Commons licence lets anyone read the paper, whatever the index says. */
export const isOpen = (l: string | null) => !!l && /^CC/.test(l);
