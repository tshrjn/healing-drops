import { Fragment } from "react";
import Link from "@/components/link";
import { authorHref, citedByHref, day, doiHref, institutionHref, known, num, paperHref, plural } from "@/lib/format";
import { citingOf } from "@/lib/references";
import { REMEDY_COMPANIES } from "@/lib/remedy-companies";
import { TOPIC_BY_ID } from "@/lib/taxonomy";
import type { Paper } from "@/lib/types";
import { More } from "./more";

type P = { paper: Paper };
export const sourceOf = (p: Paper) => (p.doi ? doiHref(p.doi) : p.sourceUrl);
const numbered = (p: Paper) => p.institutions.length > 1;

/** A name stays on one line, unless it is that of a whole group. */
const LONGEST = 34;
/** What can run over several lines keeps their normal distance on a touch screen. Its room for a finger is above and below all of them. */
const WRAPS = "pointer-coarse:inline-block pointer-coarse:py-3 pointer-coarse:leading-5";
/** Names in the order printed, each with the numbers of their institutions. The rest come after `first`, from a button. */
export function Authors({ paper: p, first, bare }: P & { first: number; /** Without the numbers, where the institutions are not listed below. */ bare?: boolean }) {
  const at = new Map(p.institutions.map((i, n) => [i.id, n + 1]));
  const some = (from: number, to?: number) => p.authors.slice(from, to).map((a, i, all) => <Fragment key={a.id}>{i > 0 && " "}<span className={a.name.length > LONGEST ? WRAPS : "whitespace-nowrap"}><Link href={authorHref(a.id)} className="name pointer-coarse:py-3.5">{a.name}</Link>{!bare && numbered(p) && a.institutionIds.some((x) => at.has(x)) && <sup className="ml-0.5 text-muted">{a.institutionIds.map((x) => at.get(x)).filter(Boolean).join(",")}</sup>}{(i < all.length - 1 || (to !== undefined && p.authors.length > to)) && ","}</span></Fragment>);
  return <>{some(0, first)}{p.authors.length > first && <More label={`and ${num(p.authors.length - first)} more`}>{some(first)}</More>}</>;
}

/** Beside an address of a company that makes homeopathic medicines, the same wherever the address is shown. */
export const CompanyChip = ({ id }: { id: string }) => known(REMEDY_COMPANIES, id) && <span className="chip ml-1.5 align-baseline text-note leading-normal">Remedy company</span>;

/** One institution, with its number when there are several. */
export function Place({ paper: p, n }: P & { n: number }) {
  const i = p.institutions[n];
  return <span className={WRAPS}>{numbered(p) && <sup className="mr-0.5 text-muted">{n + 1}</sup>}<Link href={institutionHref(i.id)} className="name pointer-coarse:py-3.5">{i.name}{i.country && !i.name.includes(i.country) && `, ${i.country}`}</Link><CompanyChip id={i.id} /></span>;
}

export const Places = ({ paper: p }: P) => <ul>{p.institutions.map((i, n) => <li key={i.id}><Place paper={p} n={n} /></li>)}</ul>;

export const Topics = ({ paper: p }: P) => <ul className="flex flex-wrap gap-2">{p.topics.map((t) => TOPIC_BY_ID.get(t) && <li key={t}><Link href={`/topic/${t}`} className="btn">{TOPIC_BY_ID.get(t)!.name}</Link></li>)}</ul>;

/** The record of a paper: where and when it came out, and its numbers. */
export function Record({ paper: p, children }: P & { /** Rows that come first. */ children?: React.ReactNode }) {
  const { by, references } = citingOf(p.id), out = "link pointer-coarse:py-3", all = citedByHref(p), page = `${paperHref(p.id)}/citations`;
  const rows: [string, React.ReactNode, unknown?][] = [
    ["Journal", [p.journal, p.volume && `${p.volume}${p.issue ? `(${p.issue})` : ""}`, p.pages].filter(Boolean).join(", ")], ["Published", day(p.publishedAt)],
    [numbered(p) ? "Institutions" : "Institution", <Places key="i" paper={p} />, p.institutions.length],
    ["DOI", <a key="d" className="link break-all pointer-coarse:py-3" href={sourceOf(p)}>{p.doi}</a>, p.doi], ["PubMed", <a key="p" className="link pointer-coarse:py-3" href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`}>{p.pmid}</a>, p.pmid],
    ["Licence", p.license ?? (p.isOpenAccess ? "Open access, licence not stated" : "All rights reserved, or not stated")], ["Cited by", <Fragment key="c">{p.citedBy > 0 && (all ? <a className={out} href={all}>{plural(p.citedBy, "paper")} in Europe PMC</a> : `${plural(p.citedBy, "paper")} in Europe PMC`)}{p.citedBy > 0 && by > 0 && ", "}{by > 0 && <Link className={out} href={`${page}#cited-by`}>{num(by)} on this site</Link>}</Fragment>, p.citedBy + by > 0],
    ["References", <Link key="r" className={out} href={`${page}#references`}>{num(references)} listed</Link>, references > 0],
  ];
  return <dl className="@container text-sm">{children}{rows.filter(([, , has = true]) => has).map(([k, v]) => <Row key={k} name={k}>{v}</Row>)}</dl>;
}
export const Row = ({ name, children }: { name: string; children: React.ReactNode }) => <div className="border-t border-rule py-2 first:border-0 @md:grid @md:grid-cols-[7rem_minmax(0,1fr)] @md:gap-x-4"><dt className="font-bold">{name}</dt><dd className="min-w-0 break-words text-soft">{children}</dd></div>;
