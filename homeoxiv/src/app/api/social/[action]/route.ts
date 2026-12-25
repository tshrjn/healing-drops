import { z } from "zod";
import { accountsOpen } from "@/auth/config";
import { deleteSignIn } from "@/auth/session";
import type { Db } from "@/db";
import type { Result } from "@/lib/act";
import { catalog } from "@/lib/catalog";
import { AWAY, isAway, liveDb } from "@/lib/live";
import * as notes from "@/lib/notes";
import { fromThisSite, readBody } from "@/lib/origin";
import * as social from "@/lib/social";
import { TOPIC_BY_ID } from "@/lib/taxonomy";
import { getViewer, type Viewer } from "@/lib/viewer";

type Action = (db: Db, me: Viewer, input: unknown) => Promise<string | void>;
const action = <T,>(schema: z.ZodType<T>, run: (db: Db, me: Viewer, v: T) => Promise<string | void>): Action => async (d, me, input) => {
  const v = schema.safeParse(input);
  if (!v.success) throw new social.UserError("That request was not understood. Reload the page and try again.", 400);
  return run(d, me, v.data);
};
const id = z.string().min(1).max(100), commentId = z.uuid();
const moderator = (me: Viewer) => { if (!me.isAdmin) throw new social.UserError("Only moderators can do that.", 403); };

const ACTIONS: Record<string, Action> = {
  star: action(z.object({ id, on: z.boolean() }), (d, me, v) => social.setStar(d, me.id, v.id, v.on)),
  follow: action(z.object({ kind: z.enum(["author", "institution", "topic"]), id, on: z.boolean() }), async (d, me, v) => {
    // A page can be asked for by an id it used to have. The one it has now is stored, so that the button and new papers find it.
    const now = v.kind === "topic" ? TOPIC_BY_ID.get(v.id) : await catalog[v.kind](v.id);
    if (v.on && !now) throw new social.UserError("That page is no longer in the catalogue.", 404);
    await social.setFollow(d, me.id, v.kind, now?.id ?? v.id, v.on);
  }),
  comment: action(z.object({ paperId: id, parentId: commentId.nullish(), body: z.string().max(6000), anchor: z.enum(["abstract", "summary", "figure", "pdf"]).nullish(), quote: z.string().max(5000).nullish(), page: z.number().int().min(1).max(5000).nullish(), draftId: z.uuid() }), (d, me, v) => social.addComment(d, me.id, v)),
  "add-note": action(z.object({ paperId: id, note: z.string().max(6000).nullish(), anchor: z.enum(["abstract", "summary", "pdf"]).nullish(), quote: z.string().max(6000).nullish(), page: z.number().int().min(1).max(5000).nullish(), nth: z.number().int().min(0).max(9999).nullish() }), (d, me, v) => notes.addNote(d, me.id, v)),
  "edit-note": action(z.object({ id: commentId, note: z.string().max(6000) }), (d, me, v) => notes.editNote(d, me.id, v.id, v.note)),
  "delete-note": action(z.object({ id: commentId }), (d, me, v) => notes.deleteNote(d, me.id, v.id)),
  "edit-comment": action(z.object({ id: commentId, body: z.string().max(6000) }), (d, me, v) => social.editComment(d, me.id, v.id, v.body)),
  "delete-comment": action(z.object({ id: commentId }), (d, me, v) => social.deleteComment(d, me.id, v.id)),
  "vote-comment": action(z.object({ id: commentId, on: z.boolean() }), (d, me, v) => social.setCommentVote(d, me.id, v.id, v.on)),
  "report-comment": action(z.object({ id: commentId, reason: z.string().max(500) }), (d, me, v) => social.reportComment(d, me.id, v.id, v.reason)),
  "hide-comment": action(z.object({ id: commentId, hidden: z.boolean() }), async (d, me, v) => { moderator(me); await social.hideComment(d, v.id, v.hidden); }),
  suspend: action(z.object({ id, on: z.boolean() }), async (d, me, v) => { moderator(me); await (v.on ? social.suspend : social.restore)(d, v.id); }),
  "dismiss-reports": action(z.object({ id: commentId }), async (d, me, v) => { moderator(me); await social.dismissReports(d, v.id); }),
  // `id` is the address of the profile, which can change with the name.
  rename: action(z.object({ name: z.string().max(200) }), (d, me, v) => social.rename(d, me.id, v.name)),
  "mark-read": action(z.object({ id: z.uuid().optional() }), (d, me, v) => social.markRead(d, me.id, v.id)),
  // `id` says whether the sign-in went too.
  "erase-me": action(z.object({}), async (d, me) => { await social.eraseUser(d, me.id, me.emailKey); return (await deleteSignIn(d, me.id).catch((e) => { console.error("could not delete a sign-in", e); return false; })) ? "all" : "data"; }),
};

const reply = (status: number, r: Result) => Response.json(r, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action: name } = await params;
  if (!Object.hasOwn(ACTIONS, name)) return reply(404, { ok: false, error: "There is no such action." });
  if (!fromThisSite(req)) return reply(403, { ok: false, error: "That request did not come from this site." });
  if (accountsOpen && (await isAway())) return reply(503, { ok: false, error: AWAY });
  const db = await liveDb();
  if (!accountsOpen || !db) return reply(503, { ok: false, error: "Accounts are not open yet, so this is unavailable." });
  const me = await getViewer(true).catch((e) => { console.error("who is signed in could not be checked", e); return undefined; });
  if (me === undefined) return reply(503, { ok: false, error: "The sign-in service is not answering, so nothing was saved. Try again in a moment." });
  if (!me) return reply(401, { ok: false, error: "Sign in to do that.", signIn: true });
  if (me.suspended && name !== "erase-me") return reply(403, { ok: false, error: social.SUSPENDED });
  try {
    return reply(200, { ok: true, id: (await ACTIONS[name](db, me, await readBody(req))) || undefined });
  } catch (e) {
    if (e instanceof social.UserError) return reply(e.status, { ok: false, error: e.message });
    console.error(`${name} failed`, e);
    return reply(500, { ok: false, error: "That did not save. Try again in a moment." });
  }
}
