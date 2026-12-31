export const num = (n: number) => n.toLocaleString("en-GB");
/** What we hold of an author, whose papers do not count notices about them. */
export const papersOf = (a: { paperCount: number }) => (a.paperCount ? plural(a.paperCount, "paper") : "only a correction or a notice");
export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const initials = (s: string) => { const w = s.replace(/\b(of|for|the|and|in|de|do|da|di|und|für)\b/gi, " ").match(/\p{L}+/gu) ?? ["?"]; return (w[0][0] + (w[1]?.[0] ?? "")).toUpperCase(); };
/** The address of the RSS feed of a page. */
export const feedPath = (path: string) => `${path === "/" ? "" : path}/feed.xml`;
/** For `alternates` in the head of a page. */
export const feedOf = (path: string, title: string) => ({ types: { "application/rss+xml": [{ url: feedPath(path), title }] } });
/** "Lancet (London, England)" as "Lancet", for lists. The index adds the place or a subtitle to tell namesakes apart. */
export const shortJournal = (name: string) => name.replace(/\s*\(.*$/, "").replace(/\s*[:=]\s.*$/, "") || name;
/** Route params arrive percent-encoded. A malformed one, or one with a null byte, is simply not found. */
export const param = (s: string) => { try { const v = decodeURIComponent(s); return v.includes("\0") ? "" : v; } catch { return ""; } };
export const paperHref = (id: string) => `/paper/${encodeURIComponent(id)}`;
export const doiHref = (doi: string) => `https://doi.org/${doi}`;
/** How Europe PMC names a paper: its source and its number there. */
export const inEuropePmc = (p: { pmid: string | null; sourceUrl: string }): [source: string, id: string] | null => { const [, source, id] = p.sourceUrl.match(/europepmc\.org\/article\/([A-Z]{3})\/(\w+)$/) ?? []; return p.pmid ? ["MED", p.pmid] : source ? [source, id] : null; };
/** The papers that cite this one, in Europe PMC. */
export const citedByHref = (p: { pmid: string | null; sourceUrl: string }) => { const at = inEuropePmc(p); return at && `https://europepmc.org/search?query=${encodeURIComponent(`CITES:${at[1]}_${at[0]}`)}`; };
/** Opens the page of the discussion that holds this comment, and scrolls to it. */
export const commentHref = (paperId: string, id: string) => `${paperHref(paperId)}?comment=${id}#c-${id}`;
export const authorHref = (id: string) => `/author/${encodeURIComponent(id)}`;
export const institutionHref = (id: string) => `/institution/${encodeURIComponent(id)}`;
/** Only a path on this site, so a link cannot send someone elsewhere after sign-in. */
export const localPath = (s: string | undefined) => (s && /^\/(?![/\\])[^\s\\]*$/.test(s) ? s : "/");
/** Looks up a word that came from an address. Every object also knows words such as "constructor", which nobody put there. */
export const known = <T>(of: Record<string, T>, word: string | undefined): T | undefined => (word !== undefined && Object.hasOwn(of, word) ? of[word] : undefined);
/** Where sign-in starts. The reader comes back to `to`. */
export const signInPath = (to: string) => `/sign-in?redirect_url=${encodeURIComponent(to)}`;

/** Why a page asks for an account, for a reader who opened it without one. Only pages that need one are here. */
const NEEDS_ACCOUNT: Record<string, string> = {
  "/library": "Your library holds the papers you star, so it needs an account.",
  "/library/notes": "Your highlights and notes are private to you, so they need an account.",
  "/library/export": "Your library holds the papers you star, so exporting it needs an account.",
  "/notifications": "Notifications are about replies to you and new papers from whom you follow, so they need an account.",
  "/?sort=following": "Following lists new papers from the authors, institutions and topics you follow, so it needs an account.",
};
export const whyAccount = (to: string) => known(NEEDS_ACCOUNT, to) ?? known(NEEDS_ACCOUNT, to.split("?")[0]);
export const signUpPath = (to: string) => `/sign-up?redirect_url=${encodeURIComponent(to)}`;

/** Beside a reader who goes by the name of an author here. We do not check names, so it says no more than that. */
export const NAMESAKE = "Reader, not verified as the author";
