"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { dismissReports, hideComment, type Result } from "@/lib/act";

function useRun() {
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<Result>) => start(async () => { const r = await fn().catch((): Result => ({ ok: false, error: "No connection. Try again." })); if (r.ok) router.refresh(); else setError(r.error); });
  return { run, busy, problem: error && <p role="alert" className="text-sm text-warn">{error}</p> };
}

export function ModerateButtons({ id }: { id: string }) {
  const { run, busy, problem } = useRun();
  return <div className="flex flex-wrap items-center gap-2"><button type="button" className="btn" disabled={busy} onClick={() => run(() => hideComment({ id, hidden: true }))}>Hide comment</button><button type="button" className="btn" disabled={busy} onClick={() => run(() => dismissReports({ id }))}>Keep it, dismiss reports</button>{problem}</div>;
}

export function ShowAgain({ id }: { id: string }) {
  const { run, busy, problem } = useRun();
  return <div className="flex flex-wrap items-center gap-2"><button type="button" className="btn" disabled={busy} onClick={() => run(() => hideComment({ id, hidden: false }))}>Show it again</button>{problem}</div>;
}
