/** How a list is narrowed, as it stands in the address. Apart from the rest of `params.ts` because the search box in the browser needs it too. */
export const FILTERS = ["topic", "study", "outcome", "institution", "journal", "company", "from", "to"] as const, SWITCHES = ["oa", "pdf", "discussed", "figures", "full", "mentions"] as const;

/** Only the filters of an address, for a new search that should keep them. Not its order, its page or the words of the last search. */
export function filtersIn(p: URLSearchParams): string {
  const kept = new URLSearchParams([...FILTERS, ...SWITCHES].flatMap((k) => { const all = p.getAll(k).filter(Boolean); return all.length ? [[k, all.join(",")]] : []; }));
  return String(kept).replaceAll("%2C", ",");
}
