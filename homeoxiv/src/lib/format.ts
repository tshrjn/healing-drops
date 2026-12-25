export const num = (n: number) => n.toLocaleString("en-GB");
export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const initials = (s: string) => { const w = s.replace(/\b(of|for|the|and|in|de|do|da|di|und|für)\b/gi, " ").match(/\p{L}+/gu) ?? ["?"]; return (w[0][0] + (w[1]?.[0] ?? "")).toUpperCase(); };
/** Route params arrive percent-encoded. A malformed one is simply not found. */
export const param = (s: string) => { try { return decodeURIComponent(s); } catch { return ""; } };
export const paperHref = (id: string) => `/paper/${encodeURIComponent(id)}`;
/** Opens the page of the discussion that holds this comment, and scrolls to it. */
export const commentHref = (paperId: string, id: string) => `${paperHref(paperId)}?comment=${id}#c-${id}`;
export const authorHref = (id: string) => `/author/${encodeURIComponent(id)}`;
export const institutionHref = (id: string) => `/institution/${encodeURIComponent(id)}`;
/** Only a path on this site, so a link cannot send someone elsewhere after sign-in. */
export const localPath = (s: string | undefined) => (s && /^\/(?![/\\])[^\s\\]*$/.test(s) ? s : "/");
/** Where sign-in starts. The reader comes back to `to`. */
export const signInPath = (to: string) => `/sign-in?redirect_url=${encodeURIComponent(to)}`;
