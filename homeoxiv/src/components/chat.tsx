"use client";
import { ArrowUp } from "lucide-react";
import Link from "@/components/link";
import { signInPath } from "@/lib/format";
import { useRef, useState } from "react";

type Turn = { question: string; answer: string };
const STARTERS = ["What did they measure, and when?", "How were people chosen and allocated?", "What are the main weaknesses?"];

export function Chat({ paperId, signedIn, limit }: { paperId: string; signedIn: boolean; limit: number }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const ask = async (question: string) => {
    if (!question.trim() || busy) return;
    const history = turns.slice(-6);
    setBusy(true); setError(null); setText(""); setTurns([...turns, { question, answer: "" }]);
    const fail = (message: string) => { setError(message); setText(question); setTurns(turns); };
    try {
      const r = await fetch(`/api/papers/${encodeURIComponent(paperId)}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, history }) });
      if (!r.ok || !r.body) fail(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? "That did not go through. Try again in a moment.");
      else {
        const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
        let answer = "";
        for (let part = await reader.read(); !part.done; part = await reader.read()) { answer += part.value; setTurns([...turns, { question, answer }]); }
      }
    } catch { fail("No connection. Your question is still here, so try again."); }
    setBusy(false); box.current?.focus({ preventScroll: true });
  };
  return (
    <section aria-labelledby="ask-title" className="mt-10 rounded-xl border border-rule bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="ask-title" className="font-display text-xl font-semibold">Ask about this paper</h2><p className="flex items-center gap-2 text-[0.8125rem]"><span className="chip">AI-generated answers</span><strong className="font-semibold text-warn">Not medical advice</strong></p></div>
      {!signedIn ? <p className="mt-2 text-soft"><Link className="link" href={signInPath(`/paper/${encodeURIComponent(paperId)}`)}>Sign in</Link> to ask questions. Answers use only this paper.</p> : <>
        {turns.length > 0 && <ol className="mt-4 max-w-[75ch] space-y-5" aria-live="polite" aria-busy={busy}>{turns.map((t, i) => <li key={i}><p className="font-semibold">{t.question}</p><p className="mt-1 font-read text-[1.0625rem] leading-relaxed whitespace-pre-wrap text-soft">{t.answer || "Reading the paper"}</p></li>)}</ol>}
        {!turns.length && <ul className="mt-3 flex flex-wrap gap-2">{STARTERS.map((s) => <li key={s}><button type="button" className="btn" onClick={() => ask(s)}>{s}</button></li>)}</ul>}
        <form className="mt-4 flex max-w-[75ch] gap-2" onSubmit={(e) => { e.preventDefault(); void ask(text); }}><input ref={box} aria-label="Your question about this paper" className="field" placeholder="Ask about the methods, results or limits" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} /><button className="btn btn-main px-3" aria-label="Ask" disabled={busy || !text.trim()}><ArrowUp size={18} aria-hidden /></button></form>
        {error && <p role="alert" className="mt-2 text-sm text-warn">{error}</p>}
        <p className="mt-2 text-sm text-muted">Answers use only this paper. You can ask {limit} questions a day.</p>
      </>}
    </section>
  );
}
