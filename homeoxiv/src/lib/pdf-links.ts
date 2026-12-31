import { targetOf, type Dest, type Doc, type Target } from "./outline";

/** What the file says about one of its links. The page is drawn from this, never from the file's own words. */
type Raw = { subtype?: string; url?: string; dest?: Dest; rect?: ArrayLike<number>; quadPoints?: ArrayLike<number> | null };
/** From 0 to 1 across and down the page. */
export type Box = { left: number; top: number; width: number; height: number };
export type PdfLink = { boxes: Box[] } & ({ url: string } | { to: Target });
type View = { width: number; height: number; convertToViewportPoint: (x: number, y: number) => number[] };

/** A link that runs over several lines has a box for each of them. */
function boxesOf({ rect, quadPoints: q }: Raw, view: View): Box[] {
  const corners = q?.length ? Array.from({ length: Math.floor(q.length / 8) }, (_, i) => Array.from({ length: 4 }, (_, k) => [q[i * 8 + k * 2], q[i * 8 + k * 2 + 1]])) : rect?.length === 4 ? [[[rect[0], rect[1]], [rect[2], rect[3]]]] : [];
  return corners.flatMap((points) => {
    const at = points.map(([x, y]) => view.convertToViewportPoint(x, y)), [x, y] = [0, 1].map((k) => at.map((p) => Math.min(1, Math.max(0, p[k] / (k ? view.height : view.width)))));
    const box = { left: Math.min(...x), top: Math.min(...y), width: Math.max(...x) - Math.min(...x), height: Math.max(...y) - Math.min(...y) };
    return box.width > 0 && box.height > 0 ? [box] : [];
  });
}

/** Only addresses that a browser opens as a page or an email. Anything else in a file, a script for one, is not a link here. */
const outside = (url: string | undefined) => { try { return url && /^(?:https?|mailto):$/.test(new URL(url).protocol) ? url : null; } catch { return null; } };

/** The links on one page of a PDF. One that leads nowhere is left out. */
export async function linksOf(doc: Doc, all: Raw[], view: View): Promise<PdfLink[]> {
  const found = await Promise.all(all.filter((a) => a.subtype === "Link").map(async (a): Promise<PdfLink | null> => {
    const boxes = boxesOf(a, view), url = outside(a.url), to = boxes.length && !url && a.dest ? await targetOf(doc, a.dest) : null;
    return !boxes.length ? null : url ? { boxes, url } : to ? { boxes, to } : null;
  }));
  return found.filter((x) => x !== null);
}

/** "doi.org/10.1186/…", for a reader who cannot see what the words under the link say. */
export const shortUrl = (url: string) => { const s = url.replace(/^(?:https?:\/\/(?:www\.)?|mailto:)/i, "").replace(/\/$/, ""); return s.length > 60 ? `${s.slice(0, 59)}…` : s; };

/** The page that an address asks for, from 1. */
export const pageIn = (v: string | string[] | null | undefined) => { const n = [v].flat()[0]; return n && /^[1-9]\d{0,3}$/.test(n) ? Number(n) : null; };
