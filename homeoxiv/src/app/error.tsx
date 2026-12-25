"use client";
export default function Failed({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="mx-auto max-w-prose py-16 text-center"><h1 className="font-display text-3xl font-semibold">This page did not load</h1><p className="mt-2 text-soft">Something went wrong on our side. Nothing you wrote elsewhere on the site is affected.</p><button type="button" className="btn btn-main mt-5" onClick={reset}>Try again</button>{error.digest && <p className="mt-4 text-sm text-muted">If it keeps happening, mention code {error.digest}.</p>}</div>;
}
