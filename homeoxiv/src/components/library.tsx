import Link from "@/components/link";

const TABS = [{ href: "/library", label: "Starred" }, { href: "/library/notes", label: "Highlights and notes" }];

export const LibraryTabs = ({ now }: { now: string }) => <nav aria-label="Library" className="mb-2 flex gap-x-5 border-b border-rule">{TABS.map((t) => <Link key={t.href} href={t.href} aria-current={now === t.href ? "page" : undefined} className="-mb-px flex min-h-11 items-center border-b-2 border-transparent font-semibold text-muted hover:text-ink aria-[current]:border-green aria-[current]:text-ink">{t.label}</Link>)}</nav>;
