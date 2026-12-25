"use client";
import { DATA_BASE } from "./nav";
import type { RubricRow } from "./types";

// Chapter files never change while a page is open, so each is fetched once and kept.
const cache = new Map<string, Promise<unknown>>();
function get<T>(path: string): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined;
  if (!p) {
    p = fetch(DATA_BASE + path).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json() as Promise<T>; });
    p.catch(() => cache.delete(path)); // Let the reader try again after a dropped connection.
    cache.set(path, p);
  }
  return p;
}
export const loadChapter = (id: string) => get<RubricRow[]>(`repertory/${id}.json`);
export const loadIndex = () => get<Record<string, [number, string][]>>("repertory/index.json");
