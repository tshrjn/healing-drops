"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { dismissReports, hideComment, suspend, type Result } from "@/lib/act";

function useRun() {
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<Result>) => start(async () => { const r = await fn().catch((): Result => ({ ok: false, error: "No connection. Try again." })); if (r.ok) router.refresh(); else setError(r.error); });
  return { run, busy, problem: error && <p role="alert" className="text-sm text-warn">{error}</p> };
}
const Row = ({ children }: { children: React.ReactNode }) => <div className="flex flex-wrap items-center gap-2">{children}</div>;

/** `gone` when the writer has deleted the comment, so that there is nothing left to hide. */
export function ModerateButtons({ id, gone, writer }: { id: string; gone: boolean; writer: { id: string; name: string } | null }) {
  const { run, busy, problem } = useRun();
  return <Row>{!gone && <button type="button" className="btn" disabled={busy} onClick={() => run(() => hideComment({ id, hidden: true }))}>Hide comment</button>}<button type="button" className="btn" disabled={busy} onClick={() => run(() => dismissReports({ id }))}>{gone ? "Close, nothing more to do" : "Keep it, dismiss reports"}</button>{writer && <Suspend {...writer} />}{problem}</Row>;
}

export function ShowAgain({ id, children }: { id: string; children?: React.ReactNode }) {
  const { run, busy, problem } = useRun();
  return <Row><button type="button" className="btn" disabled={busy} onClick={() => run(() => hideComment({ id, hidden: false }))}>Show it again</button>{children}{problem}</Row>;
}

export function Suspend({ id, name }: { id: string; name: string }) {
  const { run, busy, problem } = useRun(), [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className="btn" onClick={() => setSure(true)}>Suspend account and hide its comments</button>;
  return <Row><span className="text-sm">Suspend {name} and hide every comment they wrote?</span><button type="button" autoFocus className="btn border-warn text-warn" disabled={busy} onClick={() => run(() => suspend({ id, on: true }))}>Suspend</button><button type="button" className="btn" onClick={() => setSure(false)}>Cancel</button>{problem}</Row>;
}

export function Restore({ id }: { id: string }) {
  const { run, busy, problem } = useRun();
  return <Row><button type="button" className="btn" disabled={busy} onClick={() => run(() => suspend({ id, on: false }))}>Lift the suspension</button>{problem}</Row>;
}
