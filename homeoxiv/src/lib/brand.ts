/** The address people type for the site, with or without https:// and a last slash, as "https://example.org". */
export function siteAddress(raw: string | undefined): string | undefined {
  const s = raw?.trim();
  if (!s) return undefined;
  const given = /^https?:\/\//i.test(s) ? s : `${/^(localhost|127\.0\.0\.1)(:|\/|$)/.test(s) ? "http" : "https"}://${s}`;
  if (!/^https?:\/\/[^\s/?#@]+\/?$/i.test(given) || !URL.canParse(given)) throw new Error(`NEXT_PUBLIC_SITE_URL is "${s}", which is not the address of a site. Set it to one such as https://example.org, or leave it empty.`);
  return new URL(given).origin;
}

/** Change the site's name here. Nothing else spells it out. */
export const BRAND = {
  name: "HomeoXiv",
  /** The part of the name shown in green in the wordmark. */
  accent: "Xiv",
  parent: "Healing Drops",
  parentUrl: "https://drsheetaljain.com",
  publisher: "Dr Sheetal Jain's homeopathy clinic",
  /** What the publisher is, in the fewest words. */
  runBy: "a homeopathy clinic",
  /** Whose site it is. Nobody else can sign up under these names. */
  owner: ["Sheetal Jain", "शीतल जैन"],
  tagline: "Homeopathy research, every result included",
  description: "Search and discuss published research on homeopathy, with plain summaries that name the study type, the sample size and the limits.",
  contact: "mail@drsheetaljain.com",
  /** On Vercel the production address is known without any setting. */
  url: siteAddress(process.env.NEXT_PUBLIC_SITE_URL) ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
};
