import Anthropic from "@anthropic-ai/sdk";
import { AskInput, askRequest } from "@/lib/ask";
import { catalog } from "@/lib/catalog";
import { CHAT_DAILY_LIMIT, chatEnabled } from "@/lib/env";
import { param } from "@/lib/format";
import { hasFullText, openArticle } from "@/lib/ingest/pmc-oa";
import { liveDb } from "@/lib/live";
import { fromThisSite, readBody } from "@/lib/origin";
import { underRetraction } from "@/lib/taxonomy";
import { canUseFullText } from "@/lib/summary";
import { takeChatTurn } from "@/lib/social";
import type { Paper } from "@/lib/types";
import { getViewer } from "@/lib/viewer";

export const maxDuration = 60;
const say = (status: number, error: string) => Response.json({ error }, { status });

/** The article itself is cached for a day. If it cannot be read, the abstract is used and the model is told so. */
async function fullText(p: Paper): Promise<string | null> {
  if (!p.pmcid || !canUseFullText(p)) return null; // the same licences as for the summaries
  try {
    const found = await openArticle(p.pmcid, async (url) => { const r = await fetch(url, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(8000) }); return r.ok ? r.text() : null; });
    return found && hasFullText(found.jats) ? found.jats.body : null;
  } catch { return null; }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!chatEnabled) return say(404, "Questions are switched off on this site.");
  if (!fromThisSite(req)) return say(403, "That request did not come from this site.");
  const db = await liveDb();
  if (!db) return say(503, "Accounts cannot be reached right now, so questions cannot be answered. Try again in a few minutes.");
  const me = await getViewer(true).catch(() => undefined);
  if (me === undefined) return say(503, "The sign-in service is not answering. Try again in a moment.");
  if (!me) return say(401, "Sign in to ask a question.");
  if (me.suspended) return say(403, "A moderator has suspended this account, so it cannot ask questions.");
  const input = AskInput.safeParse(await readBody(req));
  if (!input.success) return say(400, "Questions can be up to 1,000 characters.");
  const p = await catalog.get(param((await params).id));
  if (!p) return say(404, "That paper is not in the catalogue.");
  if (underRetraction(p)) return say(409, `${p.isRetracted ? "This paper" : "Another report of this trial"} has been retracted, so questions about this paper are not answered here.`);
  if ((await takeChatTurn(db, me.id, CHAT_DAILY_LIMIT)) === null) return say(429, `You have asked ${CHAT_DAILY_LIMIT} questions today. The limit resets at midnight UTC.`);

  const stream = new Anthropic().messages.stream(askRequest(p, await fullText(p), input.data));
  req.signal.addEventListener("abort", () => stream.abort());
  const out = new TextEncoder();
  return new Response(new ReadableStream({
    async start(c) {
      let sent = false;
      try {
        for await (const e of stream) if (e.type === "content_block_delta" && e.delta.type === "text_delta") { sent = true; c.enqueue(out.encode(e.delta.text)); }
        const { stop_reason } = await stream.finalMessage();
        if (stop_reason === "max_tokens") c.enqueue(out.encode("\n\n(The answer was cut short because it was too long.)"));
        else if (stop_reason !== "end_turn") c.enqueue(out.encode(`${sent ? "\n\n" : ""}That question could not be answered. Try asking it another way.`));
      } catch (e) {
        if (!req.signal.aborted) { console.error("paper question failed", e); c.enqueue(out.encode(`${sent ? "\n\n" : ""}The answer stopped because of an error. Try again in a moment.`)); }
      }
      try { c.close(); } catch { /* the reader has gone */ }
    },
    cancel() { stream.abort(); },
  }), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
