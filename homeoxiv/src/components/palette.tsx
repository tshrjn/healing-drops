"use client";
import { Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { begins, terms, words as spaced } from "@/lib/find";
import { copyText } from "@/lib/copy";
import { paperHref } from "@/lib/format";
import { say, switchTheme, typing } from "./client";
import { startComment } from "./quoting";
import { GroupName, Kbd, OPTION, recent, searchHref, Suggested, useCtrl, useGo, useSuggestions } from "./search";

/** What can be done with a paper from the keyboard. Each presses the button that the page already has. Those without a key are only in the list of commands. */
const ON_PAPER: [key: string | undefined, find: string, label: string][] = [["s", "[data-star]", "Star"], [undefined, "[data-follow]", "Follow its authors and institutions"], ["c", "[data-cite]", "Cite"], ["p", "[data-pdf]", "PDF"], ["d", "[data-discuss]", "Discussion"], [undefined, "[data-share]", "Share"], [undefined, "[data-copy-summary]", "Copy summary"]];
/** Presses it. On the page of the paper the discussion has a box to write in, and the reader is in it at once. */
const press = (find: string, paper: HTMLElement) => {
  paper.querySelector<HTMLElement>(find)?.click();
  if (find === "[data-discuss]" && paper.matches("[data-paper-page]") && document.querySelector("#comment-box")) startComment();
};
/** What the keys copy of a paper. */
const COPIES = [["y", "Copy link", (path: string) => location.origin + path, "Link copied"], ["b", "Copy BibTeX", (path: string) => () => fetch(`${path}/cite?as=bib`).then((r) => (r.ok ? r.text() : Promise.reject())), "BibTeX copied"]] as const;
const copyOf = async ([, , text, done]: (typeof COPIES)[number], paper: HTMLElement) => { const t = text(paperHref(paper.dataset.paper ?? paper.dataset.paperPage!)); say(await copyText(t) ? done : "That did not work. Your browser may have blocked copying."); };
/** Who wrote the paper, where, and on what, as the page links to them. `most` is how many of each stand in the list before anything is typed. */
const NAMES = [{ path: "/author/", kind: "Author", most: 3 }, { path: "/institution/", kind: "Institution", most: 2 }, { path: "/topic/", kind: "Topic", most: 2 }];
const namesOf = (paper: HTMLElement) => NAMES.flatMap(({ path, kind, most }) => {
  const found = new Map<string, string>();
  for (const a of paper.querySelectorAll<HTMLAnchorElement>(`a[href^="${path}"]`)) if (!found.has(a.pathname) && !a.closest("[data-other]")) found.set(a.pathname, a.textContent!.trim());
  return [...found].map(([href, label], i) => ({ href, label, kind, first: i < most }));
});
/** The paper of the focused card, or else of the page. */
const paperHere = () => document.activeElement?.closest<HTMLElement>("[data-paper]") ?? document.querySelector<HTMLElement>("[data-paper-page]");

const LISTS = (ctrl: string) => [
  { title: "Everywhere", keys: [["/", "Search box"], [`${ctrl}K`, "Commands, pages and papers"], ["j / k", "Next or previous paper, person, place or topic of a list"], ["Enter", "Open the selected one"], ["s", "Star the paper"], ["c", "Cite the paper"], ["p", "Open its PDF"], ["d", "Go to its discussion, to write"], ["y", "Copy the link to the paper"], ["b", "Copy its reference as BibTeX"], ["?", "Show this list"]] },
  { title: "In a PDF", keys: [["\u2190 / \u2192", "Previous or next page"], ["j / k", "Next or previous page"], ["o", "Contents, when the file has them"], ["h", "Hide or show the column beside it"], ["+ / \u2212", "Larger or smaller"], ["0", "Fit to the width"], ["9", "Fit a whole page"], ["f", "Full screen"], [`${ctrl}F`, "Search in the document"]] },
];

/** j and k move real focus between the titles of papers, or the names of a list that has no papers, so Enter and screen readers work as usual. */
export function Shortcuts() {
  const dialog = useRef<HTMLDialogElement>(null), ctrl = useCtrl();
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || document.querySelector("dialog[open]")) return;
      if (e.key === "?") { e.preventDefault(); dialog.current?.showModal(); return; }
      if (e.key === "j" || e.key === "k") {
        const papers = [...document.querySelectorAll<HTMLElement>("[data-paper]")], cards = papers.length ? papers : [...document.querySelectorAll<HTMLElement>("[data-row]")], at = cards.findIndex((c) => c.contains(document.activeElement));
        const next = cards[at < 0 ? 0 : Math.min(cards.length - 1, Math.max(0, at + (e.key === "j" ? 1 : -1)))];
        next?.querySelector<HTMLElement>(papers.length ? "h2 a" : "a")?.focus({ preventScroll: true });
        next?.scrollIntoView({ block: "center" });
        return;
      }
      const button = ON_PAPER.find(([k]) => k === e.key), copy = COPIES.find(([k]) => k === e.key), paper = button || copy ? paperHere() : null;
      if (button && paper) { e.preventDefault(); press(button[1], paper); } // or the letter ends up in the box
      if (copy && paper) copyOf(copy, paper);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const [said, setSaid] = useState("");
  useEffect(() => {
    let wait: ReturnType<typeof setTimeout>;
    // Long enough to be read.
    const show = (e: Event) => { const text = (e as CustomEvent<string>).detail; clearTimeout(wait); setSaid(text); wait = setTimeout(() => setSaid(""), Math.max(2500, text.length * 90)); };
    addEventListener("say", show);
    return () => { clearTimeout(wait); removeEventListener("say", show); };
  }, []);
  return <>
    <span role="status" className={said ? "fixed bottom-20 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-paper lg:bottom-6" : "sr-only"}>{said}</span>
    <button type="button" data-keys className="link hidden lg:inline" onClick={() => dialog.current?.showModal()}>Keyboard shortcuts</button>
    <dialog ref={dialog} aria-labelledby="keys" onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }} className="m-auto w-[min(26rem,92vw)] rounded-2xl border border-rule bg-card p-6 text-ink backdrop:bg-black/50">
      <h2 id="keys" className="font-display text-xl font-semibold">Keyboard shortcuts</h2>
      {LISTS(ctrl).map((l) => <div key={l.title}><h3 className="rail-title mt-4 mb-2">{l.title}</h3><dl className="grid grid-cols-[5rem_1fr] items-center gap-y-2">{l.keys.map(([k, v]) => <div key={k} className="contents"><dt><Kbd>{k}</Kbd></dt><dd className="text-soft">{v}</dd></div>)}</dl></div>)}
      <form method="dialog" className="mt-6 text-right"><button className="btn">Close</button></form>
    </dialog>
  </>;
}

type Command = { label: string; key?: string; /** What it is, beside its name. */ note?: string; /** Tells two of the same name apart. */ id?: string; /** More words that find it. */ also?: string; run: () => void };
type Here = { title: string; items: Command[]; names: ReturnType<typeof namesOf> };
/** The other orders of the list on this page, as its tabs have them. */
const ordersHere = (): Command[] => [...(document.querySelector('nav[aria-label="Sort papers"]')?.querySelectorAll<HTMLAnchorElement>("a:not([aria-current])") ?? [])].map((a) => ({ label: a.textContent!, also: "sort order", id: a.href, run: () => a.click() }));

/** Ctrl K, or the keys on a Mac: what can be done here, the pages of the site, and what a search would suggest. */
export function Palette({ pages }: { pages: { href: string; label: string }[] }) {
  const box = useRef<HTMLDialogElement>(null), id = useId(), go = useGo(), ctrl = useCtrl();
  const [q, setQ] = useState(""), [at, setAt] = useState(0), [open, setOpen] = useState(false), [here, setHere] = useState<Here | null>(null), [orders, setOrders] = useState<Command[]>([]);
  useEffect(() => {
    const show = () => {
      if (box.current?.open) return box.current.close();
      if (document.querySelector("dialog[open]")) return;
      const paper = paperHere(), title = paper?.querySelector("h1, h2")?.textContent;
      setHere(paper ? { title: title ? `Paper: ${title}` : "This paper", items: [...ON_PAPER.flatMap(([key, find, label]) => { const el = paper.querySelector<HTMLElement>(find); return el ? [{ key, label: key === "s" && el.ariaPressed === "true" ? "Take back the star" : label, run: () => press(find, paper) }] : []; }), ...COPIES.map((c) => ({ key: c[0], label: c[1], run: () => { copyOf(c, paper); } }))], names: namesOf(paper) } : null);
      setOrders(ordersHere()); setQ(""); setAt(0); setOpen(true); box.current?.showModal();
    };
    const key = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) { e.preventDefault(); show(); } };
    document.addEventListener("keydown", key); addEventListener("palette:open", show);
    return () => { document.removeEventListener("keydown", key); removeEventListener("palette:open", show); };
  }, []);
  useEffect(() => { if (open) document.getElementById(`${id}-${at}`)?.scrollIntoView({ block: "nearest" }); }, [open, at, id]);
  const words = q.trim(), suggested = useSuggestions(open ? words : ""), mark = terms(words);
  const every: { title: string; items: Command[] }[] = [
    ...(here?.items.length ? [{ title: here.title, items: here.items }] : []),
    ...(here?.names.length ? [{ title: "Its authors, institutions and topics", items: here.names.filter((n) => words || n.first).map((n) => ({ label: n.label, note: n.kind, id: n.href, run: () => go(n.href) })) }] : []),
    { title: "Sort this list", items: orders },
    { title: "Go to", items: pages.map((p) => ({ label: p.label, run: () => go(p.href) })) },
    { title: "This site", items: [{ label: "Switch between light and dark", run: switchTheme }, { label: "Keyboard shortcuts", key: "?", run: () => document.querySelector<HTMLElement>("[data-keys]")?.click() }] },
  ];
  const commands = every.map((g) => ({ ...g, items: words ? g.items.filter((c) => begins(spaced(`${c.label} ${c.also ?? ""}`), words)) : g.items })).filter((g) => g.items.length);
  // The search comes before what it would suggest, so the place of a chosen line does not move when the suggestions arrive.
  const groups: { title: string; items: { key: string; run: () => void; show: React.ReactNode }[] }[] = [
    ...commands.map((g) => ({ title: g.title, items: g.items.map((c) => ({ key: c.id ?? c.label, run: c.run, show: <><span className="min-w-0 truncate">{c.label}</span>{c.note && <span className="shrink-0 text-muted">{c.note}</span>}{c.key && <Kbd>{c.key}</Kbd>}</> })) })),
    ...(words ? [{ title: "Search", items: [{ key: "search", run: () => { recent.add(words); go(searchHref(words)); }, show: <span>Search all papers for “{words}”</span> }] }] : []),
    ...suggested.map((g) => ({ title: g.title, items: g.items.map((s) => ({ key: s.href, run: () => go(s.href), show: <Suggested item={s} mark={mark} /> })) })),
  ];
  const flat = groups.flatMap((g) => g.items);
  const run = (n: number) => { const c = flat[n]; if (c) { box.current?.close(); c.run(); } };
  return <dialog ref={box} aria-label="Commands" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === box.current) box.current.close(); }} className="mx-auto mt-[10dvh] mb-auto w-[min(38rem,94vw)] rounded-2xl border border-rule bg-card text-ink backdrop:bg-black/50">
    {open && <div className="flex max-h-[76dvh] flex-col text-sm">
      <label className="flex items-center gap-3 border-b border-rule px-4 has-focus-visible:border-green"><Search size={17} aria-hidden className="shrink-0 text-muted" /><span className="sr-only">Type a command, or words to search for</span>
        <input autoFocus value={q} maxLength={200} autoComplete="off" spellCheck={false} role="combobox" aria-expanded aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={flat[at] ? `${id}-${at}` : undefined} placeholder="Type a command, or words to search for" className="h-13 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
          onChange={(e) => { setQ(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (flat.length) setAt((a) => (a + (e.key === "ArrowDown" ? 1 : flat.length - 1)) % flat.length); }
            else if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); run(at); }
          }} /></label>
      <div id={`${id}-list`} role="listbox" aria-label="Commands" className="overflow-y-auto pb-2">
        {groups.map((g, i) => { const before = groups.slice(0, i).reduce((n, x) => n + x.items.length, 0); return <div key={g.title} role="group" aria-label={g.title}><GroupName><span className="line-clamp-1">{g.title}</span></GroupName>
          {g.items.map((c, n) => <div key={c.key} id={`${id}-${before + n}`} role="option" aria-selected={at === before + n} onMouseMove={() => setAt(before + n)} onMouseDown={(e) => e.preventDefault()} onClick={() => run(before + n)} className={OPTION}>{c.show}</div>)}
        </div>; })}
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-rule px-4 py-2 text-note text-muted max-sm:hidden"><span><Kbd>{"\u2191 \u2193"}</Kbd> choose</span><span><Kbd>Enter</Kbd> open</span><span><Kbd>Esc</Kbd> close</span><span className="ml-auto"><Kbd>{ctrl}K</Kbd></span></p>
    </div>}
  </dialog>;
}
