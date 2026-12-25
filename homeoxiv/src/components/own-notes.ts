"use client";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Note } from "@/lib/notes";

/** What the reader has just saved or removed, until the page from the server says the same. Forgotten when the last list on the page goes, so it never meets another reader who signs in later. */
const saved = new Map<string, Note>(), gone = new Set<string>(), watching = new Set<() => void>();
let round = 0;
const tell = () => { round++; watching.forEach((f) => f()); };
const watch = (f: () => void) => { watching.add(f); return () => { watching.delete(f); if (!watching.size) { saved.clear(); gone.clear(); } }; };
export const noteSaved = (n: Note) => { saved.set(n.id, n); tell(); };
export const noteRemoved = (id: string) => { saved.delete(id); gone.add(id); tell(); };

/** The notes of the page with those changes. `paperId` is the paper that new ones belong to, and without it none are added. */
export function useOwnNotes(notes: Note[], paperId?: string): Note[] {
  const now = useSyncExternalStore(watch, () => round, () => 0);
  useEffect(() => { for (const n of notes) if (saved.get(n.id)?.note === n.note) saved.delete(n.id); }, [notes]);
  return useMemo(() => {
    const more = [...saved.values()].filter((n) => n.paperId === paperId && !notes.some((x) => x.id === n.id));
    return now && (saved.size || gone.size) ? [...notes.filter((n) => !gone.has(n.id)).map((n) => saved.get(n.id) ?? n), ...more] : notes;
  }, [notes, paperId, now]);
}
