/** What a reader can change. Each call goes to /api/social/<name>, which checks the input and who is asking. */
import type { Anchor, FollowKind } from "./social";

export type Result = { ok: true; id?: string } | { ok: false; error: string; signIn?: true };

const send = <T,>(name: string) => async (input: T): Promise<Result> => {
  const r = await fetch(`/api/social/${name}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
  return r.json().catch(() => ({ ok: false, error: "That did not save. Try again in a moment." })) as Promise<Result>;
};
type Id = { id: string };
export const star = send<Id & { on: boolean }>("star");
export const follow = send<Id & { kind: FollowKind; on: boolean }>("follow");
export const comment = send<{ paperId: string; body: string; /** The same for every try at posting one text. */ draftId: string; parentId?: string; anchor?: Anchor; quote?: string; page?: number | null }>("comment");
export const addNote = send<{ paperId: string; note?: string; anchor?: Anchor; quote?: string; page?: number | null; nth?: number }>("add-note");
export const editNote = send<Id & { note: string }>("edit-note");
export const deleteNote = send<Id>("delete-note");
export const editComment = send<Id & { body: string }>("edit-comment");
export const deleteComment = send<Id>("delete-comment");
export const voteComment = send<Id & { on: boolean }>("vote-comment");
export const reportComment = send<Id & { reason: string }>("report-comment");
export const hideComment = send<Id & { hidden: boolean }>("hide-comment");
export const dismissReports = send<Id>("dismiss-reports");
export const suspend = send<Id & { on: boolean }>("suspend");
/** One notification, or all of them. */
export const markRead = send<Partial<Id>>("mark-read");
export const rename = send<{ name: string }>("rename");
export const eraseMe = send<Record<string, never>>("erase-me");
