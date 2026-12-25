import Link from "@/components/link";
import { num } from "@/lib/format";

const TABS = [{ href: "/library", label: "Starred" }, { href: "/library/notes", label: "Highlights and notes" }];

export const LibraryTabs = ({ now }: { now: string }) => <nav aria-label="Library" className="mb-2 flex gap-x-5 border-b border-rule">{TABS.map((t) => <Link key={t.href} href={t.href} aria-current={now === t.href ? "page" : undefined} className="-mb-px flex min-h-11 items-center border-b-2 border-transparent font-semibold text-muted hover:text-ink aria-[current]:border-green aria-[current]:text-ink">{t.label}</Link>)}</nav>;

export const LibraryPages = ({ path, page, pages }: { path: string; page: number; pages: number }) => (pages > 1 && page <= pages ? <nav aria-label="Pages" className="flex items-center justify-between py-6">{page > 1 ? <Link className="btn" href={`${path}?page=${page - 1}`}>Previous</Link> : <span />}<span className="text-sm text-muted">Page {num(page)} of {num(pages)}</span>{page < pages ? <Link className="btn" href={`${path}?page=${page + 1}`}>Next</Link> : <span />}</nav> : null);
