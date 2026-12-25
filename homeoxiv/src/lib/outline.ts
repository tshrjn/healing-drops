import type { PDFDocumentProxy } from "pdfjs-dist";

/** One line of a PDF's own list of contents. `top` is measured from the bottom of the page, as in the file. */
export type Heading = { title: string; depth: number; page: number; top: number | null };
type Raw = { title: string; dest: string | unknown[] | null; items: Raw[] };

/** How far up the page a destination points. Some name only the page. */
function topOf(dest: unknown[]): number | null {
  const kind = (dest[1] as { name?: string } | undefined)?.name, at = kind === "XYZ" ? dest[3] : kind === "FitH" || kind === "FitBH" ? dest[2] : kind === "FitR" ? dest[5] : null;
  return typeof at === "number" ? at : null;
}

/** The contents that the publisher put in the file, or none. A single line that holds all the others is the title of the paper, which the reader already sees. */
export async function outlineOf(doc: Pick<PDFDocumentProxy, "getOutline" | "getDestination" | "getPageIndex" | "numPages">): Promise<Heading[]> {
  const all: Heading[] = [];
  const walk = async (items: Raw[], depth: number) => {
    for (const { title, dest, items: under } of items) {
      const to = typeof dest === "string" ? await doc.getDestination(dest).catch(() => null) : dest, name = title.replace(/\s+/g, " ").trim();
      const page = !to || to[0] == null ? null : typeof to[0] === "number" ? to[0] : await doc.getPageIndex(to[0] as Parameters<typeof doc.getPageIndex>[0]).catch(() => null);
      if (to && page !== null && page >= 0 && page < doc.numPages && name && !name.startsWith("_")) all.push({ title: name, depth, page: page + 1, top: topOf(to) });
      await walk(under, depth + 1);
    }
  };
  await walk(((await doc.getOutline()) ?? []) as Raw[], 0);
  const least = Math.min(...all.map((h) => h.depth)), top = all.filter((h) => h.depth === least);
  const list = top.length === 1 && all[0] === top[0] && all.length > 2 ? all.slice(1) : all, from = Math.min(...list.map((h) => h.depth));
  return list.length > 1 ? list.map((h) => ({ ...h, depth: h.depth - from })) : [];
}
