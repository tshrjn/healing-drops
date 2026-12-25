import { cache } from "react";
import { catalog, type ListQuery, type Sort } from "@/lib/catalog";
import { liveDb } from "@/lib/live";
import { listQuery, type FeedState } from "@/lib/params";
import { followsOf } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

/** A list of papers with its filters, on the page at `path`. `scope` is the person, place or topic that the page is about. */
export type ListOf = { path: string; state: FeedState; /** Its order when the address names none. */ fallback: Sort; scope?: Partial<ListQuery> };

/** Only needed on the Following tab. */
export const followed = cache(async (state: FeedState) => {
  if (state.sort !== "following") return undefined;
  const [db, me] = await Promise.all([liveDb(), getViewer()]);
  return db && me ? followsOf(db, me.id) : { author: [], institution: [], topic: [] };
});
/** The papers and the filters beside them both need it, and ask for it once when they are given the same `state` and `scope`. */
export const found = cache(async (state: FeedState, scope?: Partial<ListQuery>) => catalog.list(listQuery(state, scope, await followed(state))));
/** The same for the counts beside the choices, which the top of the page of a person or a place shows too. */
export const facetsOf = cache(async (state: FeedState, scope?: Partial<ListQuery>) => catalog.facets(listQuery(state, scope, await followed(state))));
