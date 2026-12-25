"use client";
/** `retry` asks the server again. A dropped connection to the database is over in a moment. */
export default function Failed({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <div className="mx-auto max-w-prose py-16 text-center"><h1 className="font-display text-3xl font-semibold">This page did not load</h1><p className="mt-2 text-soft">Something went wrong on our side. It is usually over in a moment. Nothing you wrote elsewhere on the site is affected.</p><button type="button" className="btn btn-main mt-5" onClick={retry}>Try again</button>{error.digest && <p className="mt-4 text-sm text-muted">If it keeps happening, mention code {error.digest}.</p>}</div>;
}
