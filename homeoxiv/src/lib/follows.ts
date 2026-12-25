import { sql, type SQL } from "drizzle-orm";

/** Whether a paper belongs to a row `f` of `follows`. A topic brings only papers about homeopathy, as it does on the Following tab. */
export const matches = (paper: SQL) => sql`((f.kind = 'author' and f.target_id = any(${paper}.author_ids)) or (f.kind = 'institution' and f.target_id = any(${paper}.institution_ids)) or (f.kind = 'topic' and ${paper}.about_homeopathy and f.target_id = any(${paper}.topics)))`;
