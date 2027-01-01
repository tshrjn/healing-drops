import { CHAPTERS } from "./chapters";
import { NOTES, REMEDIES } from "./data";
import { ISSUES } from "./newsletter";

/** Every address in the reference, for the sitemap, the preview and the link test. */
export const REFERENCE_PATHS = ["/reference", "/remedies", ...REMEDIES.map((r) => `/remedies/${r.id}`), "/repertory", "/repertory/how-to-read", ...CHAPTERS.map((c) => `/repertory/${c.id}`), "/compare", "/notes", ...NOTES.map((n) => `/notes/${n.id}`), "/newsletter", ...ISSUES.map((i) => `/newsletter/${i.no}`), "/evidence", "/editorial-policy", "/corrections", "/editor"];
