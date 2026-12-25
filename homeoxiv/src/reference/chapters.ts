import chaptersJson from "../../data/reference/chapters.json";
import type { Chapter } from "./types";

// Kept apart from data.ts so that the repertory tool does not send every remedy and paper note to the browser.
export const CHAPTERS = chaptersJson.chapters as Chapter[];
export const CHAPTER_BY_ID = new Map(CHAPTERS.map((c) => [c.id, c]));
export const RUBRIC_COUNT = chaptersJson.rubrics;
/** Latin names for every abbreviation the repertory uses, not only the 30 remedies with a page. */
export const REMEDY_NAMES = chaptersJson.remedies as Record<string, string>;
