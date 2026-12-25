/** Unposted comments, kept in this tab only. They come back after sign-in or a reload, and only the reader can post them. */
export type Draft<T = unknown> = { text: string; on: T | null; /** Set once this text was sent, so that sending it again cannot post it twice. */ sent?: string };
const PREFIX = "draft:";
const name = (paperId: string, parentId?: string) => `${PREFIX}${paperId}:${parentId ?? "top"}`;
const store = () => { try { return sessionStorage; } catch { return null; } };

export const drafts = {
  get<T>(paperId: string, parentId?: string): Draft<T> | null {
    try { return JSON.parse(store()?.getItem(name(paperId, parentId)) ?? "null"); } catch { return null; }
  },
  set(paperId: string, parentId: string | undefined, d: Draft) {
    try { if (d.text.trim()) store()?.setItem(name(paperId, parentId), JSON.stringify(d)); else store()?.removeItem(name(paperId, parentId)); } catch { /* storage is full or blocked */ }
  },
  drop(paperId: string, parentId?: string) { store()?.removeItem(name(paperId, parentId)); },
  /** Comments on this paper that have an unposted reply. */
  replies(paperId: string): string[] {
    const s = store(), start = `${PREFIX}${paperId}:`;
    return s ? Object.keys(s).filter((k) => k.startsWith(start) && !k.endsWith(":top")).map((k) => k.slice(start.length)) : [];
  },
  /** For signing out, so that the next person at this computer does not see them. */
  clear() { const s = store(); if (s) for (const k of Object.keys(s)) if (k.startsWith(PREFIX)) s.removeItem(k); },
};
