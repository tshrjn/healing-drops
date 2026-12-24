import notesJson from "../../data/reference/notes.json";
import remediesJson from "../../data/reference/remedies.json";
import type { Note, Remedy } from "./types";

export const REMEDIES = remediesJson as unknown as Remedy[];
export const REMEDY_BY_ID = new Map(REMEDIES.map((r) => [r.id, r]));
export const NOTES = notesJson as unknown as Note[];
export const NOTE_BY_ID = new Map(NOTES.map((n) => [n.id, n]));
export const NOTE_BY_PMID = new Map(NOTES.filter((n) => n.pmid).map((n) => [n.pmid!, n]));
export const notesFor = (remedy: string) => NOTES.filter((n) => n.remedies.includes(remedy));
