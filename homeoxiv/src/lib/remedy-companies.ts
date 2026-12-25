/**
 * Companies that make or sell homeopathic medicines, by the id of their page. Listed only where the name itself or the record of a paper
 * here says so, with the words that do. A company that we only know from elsewhere is not listed. `says` is quoted from `paper` as printed.
 */
export type RemedyCompany = { why: string; says?: string; paper?: string };
export const REMEDY_COMPANIES: Record<string, RemedyCompany> = {
  "biologische-heilmittel-heel-gmbh": { why: "A paper here calls it", says: "a manufacturer of Homeopathic Preparations", paper: "42865583" },
  "deutsche-homoopathie-union": { why: "The name means “German homeopathy union”, and a paper here names the company that makes its medicines as", says: "DHU-Arzneimittel GmbH & Co. KG", paper: "41819482" },
  "hevert-arzneimittel-gmbh": { why: "The name says that it makes medicines, and a review here of research on homeopathic preparations says:", says: "none of the publications included in this review used Hevert products", paper: "29377709" },
  "cassella-med-gmbh": { why: "A trial here of a homeopathic cough syrup calls it", says: "the marketing authorisation holder of the study product", paper: "29558782" },
  "hn-cristiano-homeopathic-laboratory-and-pharmacy": { why: "The name says that it is a homeopathic laboratory and pharmacy." },
};
