/**
 * One letter as the search inside a PDF sees it. Capitals, accents, spaces, quotation marks and hyphens do not count, because a
 * PDF breaks words where its lines end, and often leaves out the space between two pieces of text.
 */
export const plain = (letter: string) => letter.normalize("NFKD").replace(/[\s\p{M}\p{Pd}\u00ad\u2212"'“”‘’]/gu, "").toLowerCase();
/** Letter by letter, so that text from the file and text on the page come out the same. */
export const fold = (text: string) => Array.from(text, plain).join("");

/** How often the words stand in the text, both already folded. */
export function count(text: string, words: string): number {
  let n = 0;
  if (words) for (let at = text.indexOf(words); at >= 0; at = text.indexOf(words, at + words.length)) n++;
  return n;
}

export type Hit = { page: number; nth: number };
/** Every place that holds the words, page by page. `pages` may still be growing. */
export const hits = (pages: string[], words: string): Hit[] => pages.flatMap((t, i) => Array.from({ length: count(t, words) }, (_, nth) => ({ page: i + 1, nth })));
/** The first place on this page or after it, or the first of all. Null while the pages read so far cannot tell. */
export const firstFrom = (found: Hit[], page: number, read: number, pages: number): Hit | null => found.find((h) => h.page >= page) ?? (read >= pages ? found[0] ?? null : null);
