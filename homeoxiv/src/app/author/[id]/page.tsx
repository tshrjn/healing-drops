import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Feed } from "@/components/feed";
import { Follow, PageHead } from "@/components/page-head";
import { catalog } from "@/lib/catalog";
import { authorHref, initials, institutionHref, num, param, plural } from "@/lib/format";
import { nameKey } from "@/lib/names";
import { readFeed, type Search } from "@/lib/params";
import { maybeSame } from "@/lib/people";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Search> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await catalog.author(param((await params).id));
  return a ? { title: a.name, description: `Papers on homeopathy by ${a.name}.`, alternates: { canonical: authorHref(a.id) } } : { title: "Author not found" };
}

export default async function AuthorPage({ params, searchParams }: Props) {
  const a = await catalog.author(param((await params).id));
  if (!a) notFound();
  if (a.id !== param((await params).id)) permanentRedirect(authorHref(a.id));
  const surname = nameKey(a).block.split(" ")[0]; // folded, as names are stored for search
  const [places, same] = await Promise.all([catalog.institutions({ ids: a.institutionIds, limit: 6 }), catalog.authors({ q: surname, limit: 500 })]);
  const others = maybeSame(a, same);
  return <>
    <PageHead title={a.name} mark={<span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-green-soft font-display text-xl font-semibold text-green">{initials(a.name)}</span>} action={<Follow kind="author" id={a.id} name={a.name} />}>
      {places.length > 0 && <p>{places.map((i, n) => <span key={i.id}>{n > 0 && ", "}<Link href={institutionHref(i.id)} className="hover:text-green hover:underline">{i.name}</Link></span>)}</p>}
      <p className="text-sm text-muted">{plural(a.paperCount, "paper")} here{a.orcid && <>. ORCID <a className="link" href={`https://orcid.org/${a.orcid}`}>{a.orcid}</a></>}. {places.length > 0 && "Affiliations are as printed on the papers, and may be out of date."}</p>
      <p className="mt-1 text-sm text-muted">{a.orcid ? "We grouped these papers by ORCID and name." : a.paperCount > 1 ? "We grouped these papers by matching the name, plus a shared institution, co-authors or journal. The match has not been confirmed." : "This page is based on a name match alone."} The author did not make this page and has not joined this site by being listed.</p>
    </PageHead>
    {others.length > 0 && <div className="mb-4 rounded-lg bg-sunk px-4 py-3 text-sm"><h2 className="font-bold">May be the same person</h2><p>The name fits, but the papers do not link {others.length === 1 ? "this author" : "these authors"} to {a.name} firmly enough, so we keep them apart.</p><ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">{others.slice(0, 8).map((o) => <li key={o.id}><Link className="link" href={authorHref(o.id)}>{o.name}, {plural(o.paperCount, "paper")}</Link></li>)}{others.length > 8 && <li className="text-muted">and {num(others.length - 8)} more</li>}</ul></div>}
    <div className="max-w-4xl"><Feed path={authorHref(a.id)} state={readFeed(await searchParams, "new")} fallback="new" scope={{ author: a.id }} /></div>
  </>;
}
