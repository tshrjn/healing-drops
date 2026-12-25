/** Change the site's name here. Nothing else spells it out. */
export const BRAND = {
  name: "HomeoXiv",
  /** The part of the name shown in green in the wordmark. */
  accent: "Xiv",
  parent: "Healing Drops",
  parentUrl: "https://drsheetaljain.com",
  publisher: "Dr Sheetal Jain's homeopathy clinic",
  /** Whose site it is. Nobody else can sign up under these names. */
  owner: ["Sheetal Jain", "शीतल जैन"],
  tagline: "Homeopathy research, every result included",
  description: "Search and discuss published research on homeopathy, with plain summaries that name the study type, the sample size and the limits.",
  contact: "mail@drsheetaljain.com",
  /** On Vercel the production address is known without any setting. */
  url: process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
};
