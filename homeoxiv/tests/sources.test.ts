import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { sourcesReport } from "../src/lib/ingest/report";
import { readPapers, readSources, writePapers } from "../src/lib/store";
import type { Paper } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

const made: string[] = [];
const folder = () => { const d = mkdtempSync(join(tmpdir(), "hx-")); made.push(d); return d; };
afterAll(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });
const TODAY = new Date().toISOString().slice(0, 10);

describe("a check of the sources", () => {
  // Invented records. Europe PMC still lists the first. PubMed knows the second, which is retracted now, and has never heard of the others.
  const paper = (id: string, more: Partial<Paper> = {}): Paper => ({ ...fixturePapers[3], id, pmid: id, doi: `10.9999/x.${id}`, title: `Homeopathy fixture ${id}`, isRetracted: false, retractionNotice: null, summary: null, ...more });
  const previous = [paper("71"), paper("72", { summary: { ...fixturePapers[1].summary!, sourceHash: undefined } as never }), paper("73"), paper("PMC74", { pmid: null, pmcid: null }), paper("PMC75", { pmid: "75", pmcid: null })];
  const article = (id: string, notice = "") => `<PubmedArticle><MedlineCitation><PMID>${id}</PMID><Article><ArticleTitle>Homeopathy fixture ${id}</ArticleTitle><Journal><Title>Test Journal</Title><JournalIssue><PubDate><Year>2020</Year></PubDate></JournalIssue></Journal></Article>${notice}</MedlineCitation></PubmedArticle>`;
  const retracted = '<CommentsCorrectionsList><CommentsCorrections RefType="RetractionIn"><RefSource>Test J. 2026;1:1. doi: 10.9999/notice.72</RefSource><PMID>99</PMID></CommentsCorrections></CommentsCorrectionsList>';
  const stub = `globalThis.fetch = async (url) => {
    const u = new URL(url), listed = u.searchParams.get("sort")?.startsWith("P_PDATE") || u.searchParams.get("sort")?.startsWith("CITED");
    const say = (b) => new Response(typeof b === "string" ? b : JSON.stringify(b));
    if (u.host === "www.ebi.ac.uk") return say({ hitCount: 1, resultList: { result: listed ? [{ id: "71", source: "MED", pmid: "71", doi: "10.9999/x.71", title: "Homeopathy fixture 71", firstPublicationDate: "2020-01-01", journalInfo: { journal: { title: "Test Journal" } } }] : [] } });
    if (u.pathname.endsWith("esearch.fcgi")) return say({ esearchresult: { idlist: [] } });
    if (u.pathname.endsWith("efetch.fcgi")) { const all = ${JSON.stringify({ 71: article("71"), 72: article("72", retracted), 75: article("75", retracted) })}; return say("<PubmedArticleSet>" + u.searchParams.get("id").split(",").map((i) => all[i] ?? "").join("") + "</PubmedArticleSet>"); }
    throw new Error("not expected: " + url);
  };`;
  const ingest = (cwd: string) => spawnSync(resolve("node_modules/.bin/tsx"), [resolve("scripts/ingest.ts"), "--out", "data/papers.ndjson"], { cwd, encoding: "utf8", env: { ...process.env, NODE_OPTIONS: `--import=${pathToFileURL(join(cwd, "stub.mjs"))}` } });

  it("asks PubMed about papers that the lists no longer give, and says how many nobody could tell about", () => {
    const cwd = folder(), file = join(cwd, "data/papers.ndjson"), sources = join(cwd, "data/sources.json");
    mkdirSync(join(cwd, "data")); writeFileSync(join(cwd, "stub.mjs"), stub); writePapers(file, previous);
    const run = ingest(cwd);
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain("2 papers could not be looked up at all: 73, PMC74");
    const now = new Map(readPapers(file).map((p) => [p.id, p]));
    expect([...now].map(([id, p]) => [id, p.isRetracted]).sort()).toEqual([["71", false], ["72", true], ["73", false], ["PMC74", false], ["PMC75", true]]);
    expect(now.get("72")).toMatchObject({ summary: null, retractionNotice: { url: expect.stringMatching(/^https:\/\//) } });
    expect(readSources(sources)).toEqual({ checked: TODAY, missed: 2 });
    // Answers kept from an earlier run are as old as they are, and the day is that of the oldest.
    const then = new Date(Date.now() - 20 * 3_600_000);
    for (const f of readdirSync(join(cwd, ".cache/http"))) utimesSync(join(cwd, ".cache/http", f), then, then);
    expect(ingest(cwd).status).toBe(0);
    expect(readSources(sources)!.checked).toBe(then.toISOString().slice(0, 10));
  }, 60_000);
  it("reads the day only from a whole file", () => {
    const file = join(folder(), "sources.json");
    expect(readSources(file)).toBeNull();
    writeFileSync(file, '{"checked":"soon"}'); expect(readSources(file)).toBeNull();
    writeFileSync(file, '{"checked":"2026-01-02"}'); expect(readSources(file)).toEqual({ checked: "2026-01-02", missed: 0 });
    expect(readSources("data/sources.json")).toMatchObject({ checked: expect.stringMatching(/^2\d{3}-/) });
  });
});

describe("the report on a check", () => {
  const p = (id: string, more: Partial<Paper> = {}): Paper => ({ ...fixturePapers[1], id, pmid: id, title: `Fixture ${id}`, isRetracted: false, retractionNotice: null, retractedTrial: null, also: undefined, summary: null, ...more });
  const summary = fixturePapers[1].summary, when = { checked: "2026-12-25", missed: 0 };
  it("puts a new retraction in the title and first in the text", () => {
    const { title, body } = sourcesReport([p("1", { summary }), p("2")], [p("1", { isRetracted: true, retractionNotice: { url: "https://doi.org/10.9999/n", reference: null } }), p("2", { retractedTrial: { number: "NCT1", report: "1" } }), p("3")], when, { tests: true, run: "https://github.com/x/y/actions/runs/1" });
    expect(title).toBe("HomeoXiv sources, 25 Dec 2026: 1 NEW RETRACTION, 1 new paper");
    expect(body).toContain("**1 paper here has been retracted since the last check.**");
    expect(body).toContain("- [1](https://pubmed.ncbi.nlm.nih.gov/1/) `Fixture 1` (");
    expect(body).toContain("[notice](https://doi.org/10.9999/n), its summary goes");
    expect(body.indexOf("## Retracted since")).toBeLessThan(body.indexOf("## Another report")); expect(body.indexOf("## Another report")).toBeLessThan(body.indexOf("## New papers"));
    expect(body).toMatch(/The tests pass on this data.*\[the run\]\(https:\/\/github\.com\/x\/y\/actions\/runs\/1\)/);
  });
  it("tells of a mark that is gone, a summary that was dropped, a paper that left, and what could not be looked up", () => {
    const { title, body } = sourcesReport([p("1", { isRetracted: true }), p("2", { summary }), p("4"), p("5")], [p("1"), p("2", { title: "Another title" }), p("6", { also: ["5"] })], { ...when, missed: 3 }, { tests: false });
    expect(title).toBe("HomeoXiv sources, 25 Dec 2026: 1 no longer marked as retracted, 0 new papers, tests fail");
    expect(body.match(/^## .*/gm)).toEqual(["## No longer marked as retracted: 1", "## Summary taken away: 1", "## No longer in the file: 1", "## The rest"]);
    expect(body).toContain("- 3 papers could not be looked up"); expect(body).toContain("**The tests fail on this data.**");
  });
  it("counts a paper that was joined with another record as known, and is quiet when nothing happened", () => {
    expect(sourcesReport([p("5")], [p("6", { also: ["5"], isRetracted: true })], when, { tests: true }).title).toContain("1 NEW RETRACTION, 0 new papers");
    expect(sourcesReport([p("5")], [p("5", { citedBy: 99 })], when, { tests: true }).title).toBe("HomeoXiv sources, 25 Dec 2026: 0 new papers");
  });
  it("lets no title from outside write a link, call a person or break the list", () => {
    const { body } = sourcesReport([], [p("7", { title: "A `trick` @someone\n\n## Merge now <img src=x> [here](https://bad.example)" })], when, { tests: true, run: "javascript:x) [y](z" });
    expect(body).toContain("`A trick @someone ## Merge now <img src=x> [here](https://bad.example)`");
    expect(body).not.toContain("javascript:"); expect(body.match(/^## /gm)).toHaveLength(2);
  });
  it("stays short enough for a pull request", () => {
    const many = Array.from({ length: 3000 }, (_, i) => p(String(i + 10), { title: "Long ".repeat(200) }));
    const { body } = sourcesReport(many, many.map((x) => ({ ...x, isRetracted: true })), when, { tests: true });
    expect(body.length).toBeLessThan(60_000); expect(body).toContain("- and 2940 more");
  });
});

describe("the pull request with a check", () => {
  // A Git server in a folder, and a `gh` that writes down what it was asked and answers from a file.
  const setup = () => {
    const d = folder(), env = { ...process.env, PATH: `${d}/bin:${process.env.PATH}`, GITHUB_REPOSITORY: "owner/repo", GIT_CONFIG_GLOBAL: "/dev/null", GIT_AUTHOR_NAME: "P", GIT_AUTHOR_EMAIL: "p@example.org", GIT_COMMITTER_NAME: "P", GIT_COMMITTER_EMAIL: "p@example.org", LOG: `${d}/log`, SAYS: `${d}/says` };
    const sh = (cmd: string, cwd = `${d}/work`) => execFileSync("bash", ["-ec", cmd], { cwd, env, encoding: "utf8" }).trim();
    mkdirSync(`${d}/bin`); mkdirSync(`${d}/says`); mkdirSync(`${d}/from`);
    writeFileSync(`${d}/bin/gh`, `#!/usr/bin/env bash
echo "$@" >> "$LOG"
case "$*" in *compare*) cat "$SAYS/others";; *"-X POST"*) [ ! -e "$SAYS/refuse" ] || { echo "GitHub Actions is not permitted to create or approve pull requests." >&2; exit 1; }; echo "Opened";; *"-X PATCH"*) echo "Updated";; *"pulls?state=open"*) cat "$SAYS/open";; *) exit 9;; esac
`); chmodSync(`${d}/bin/gh`, 0o755);
    writeFileSync(`${d}/says/others`, "0\n"); writeFileSync(`${d}/says/open`, "\n"); writeFileSync(`${d}/log`, "");
    sh("git init -q --bare -b main server.git && git clone -q server.git work 2>/dev/null", d);
    mkdirSync(`${d}/work/homeoxiv/data`, { recursive: true }); mkdirSync(`${d}/work/homeoxiv/scripts`); cpSync("scripts/sources-pr.sh", `${d}/work/homeoxiv/scripts/sources-pr.sh`);
    writeFileSync(`${d}/work/homeoxiv/data/papers.ndjson`, "old\n");
    sh("git checkout -q -B main && git add . && git commit -qm first && git push -q origin main");
    const run = (papers: string, title = "Sources: 1 NEW RETRACTION") => {
      for (const [f, t] of Object.entries({ "papers.ndjson": papers, "sources.json": "{}\n", "title.txt": `${title}\n`, "body.md": "Body\n" })) writeFileSync(`${d}/from/${f}`, t);
      writeFileSync(`${d}/log`, ""); sh("git checkout -q main");
      const r = spawnSync("homeoxiv/scripts/sources-pr.sh", [`${d}/from`], { cwd: `${d}/work`, env, encoding: "utf8" });
      return { status: r.status, out: r.stdout, asked: readFileSync(`${d}/log`, "utf8") };
    };
    return { d, sh, run, at: (ref: string) => sh(`git show ${ref}:homeoxiv/data/papers.ndjson`, `${d}/server.git`) };
  };

  it("is opened once and then updated, on a branch of its own", () => {
    const { d, sh, run, at } = setup();
    const first = run("new\n");
    expect([first.status, first.out], first.out).toEqual([0, "Opened\n"]);
    expect(first.asked).toMatch(/-X POST repos\/owner\/repo\/pulls -f base=main -f head=homeoxiv-sources -f title=Sources: 1 NEW RETRACTION -F body=@.*body\.md/);
    expect([at("homeoxiv-sources"), at("main")]).toEqual(["new", "old"]);
    expect(sh("git log --format='%an %ae %s' main..homeoxiv-sources", `${d}/server.git`)).toBe("github-actions[bot] 41898282+github-actions[bot]@users.noreply.github.com Sources: 1 NEW RETRACTION");
    writeFileSync(`${d}/says/open`, "12\n");
    const second = run("newer\n");
    expect([second.status, second.out]).toEqual([0, "Updated\n"]); expect(second.asked).toContain("-X PATCH repos/owner/repo/pulls/12"); expect(second.asked).not.toContain("POST");
    expect([at("homeoxiv-sources"), sh("git rev-list --count main..homeoxiv-sources", `${d}/server.git`)]).toEqual(["newer", "1"]);
  });
  it("leaves the branch alone when somebody else has worked on it, and still says what was found", () => {
    const { d, run, at } = setup();
    run("new\n"); writeFileSync(`${d}/says/others`, "2\n");
    const r = run("newer\n");
    expect(r.status).toBe(1); expect(r.out).toMatch(/::error::Sources: 1 NEW RETRACTION\. This was not saved, because the branch homeoxiv-sources has commits by somebody else/);
    expect(at("homeoxiv-sources")).toBe("new");
  });
  it("names the setting when GitHub does not let an Action open one, and stops when there is nothing to say", () => {
    const { d, run, sh } = setup();
    writeFileSync(`${d}/says/refuse`, "");
    const r = run("new\n");
    expect(r.status).toBe(1); expect(r.out).toContain("Allow GitHub Actions to create and approve pull requests");
    sh("git checkout -q main && printf '{}\\n' > homeoxiv/data/sources.json && git add . && git commit -qm second && git push -q origin main");
    const none = run("old\n");
    expect([none.status, none.out]).toEqual([0, "Nothing has changed.\n"]);
  });
  it("asks for no more rights than it needs, and gives the ones to write to no code from npm", () => {
    const flow = readFileSync("../.github/workflows/homeoxiv-sources.yml", "utf8"), [head, look, propose] = flow.split(/^ {2}(?:look|propose):\n/m);
    expect(head).toMatch(/^permissions: \{\}$/m); expect(flow).not.toMatch(/secrets\.|write-all|pull_request_target|ANTHROPIC/);
    expect(look.match(/permissions:\n((?: {6}\S.*\n)+)/)![1].trim()).toBe("contents: read"); expect(look).toContain("persist-credentials: false");
    expect(propose.match(/permissions:\n((?: {6}\S.*\n)+)/)![1].trim().split(/\n\s*/)).toEqual(["contents: write", "pull-requests: write"]); expect(propose).not.toMatch(/\bnpm |npx|node |setup-node/);
    // What a step runs holds no value that GitHub puts in, so nothing from outside can become a command.
    for (const [step] of flow.matchAll(/run: (?:\|\n(?: {10}.*\n)+|.*\n)/g)) expect(step).not.toContain("${{");
  });
});
