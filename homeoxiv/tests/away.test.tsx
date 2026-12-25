import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";
import type { Paper } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

// The database is set up and does not answer.
vi.mock("../src/lib/live", () => ({ liveDb: async () => null, isAway: async () => true, canUseAccounts: async () => false, AWAY: "Accounts and comments cannot be reached right now, so nothing was saved." }));
vi.mock("../src/auth/config", () => ({ accountsOpen: true, devAuth: false }));
vi.mock("../src/auth/session", () => ({ sessionUser: async () => { throw new Error("must not be asked"); }, unconfirmedEmail: async () => null }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), usePathname: () => "/", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push() {}, refresh() {}, replace() {} }) }));
vi.mock("../src/lib/catalog", async (original) => {
  const { memoryCatalog } = await import("../src/lib/catalog/memory");
  return { ...(await original<object>()), catalog: memoryCatalog([{ ...fixturePapers[1], id: "9100", pmid: "9100", isPreprint: false, license: "CC BY", pdfUrl: "https://example.org/x.pdf" } as Paper, ...fixturePapers]) };
});

const html = async (page: React.ReactNode) => new Response((await prerender(page as React.ReactElement)).prelude).text();
const search = (s: Record<string, string> = {}) => ({ searchParams: Promise.resolve(s) }), params = <T extends Record<string, string>>(o: T) => ({ params: Promise.resolve(o) });
const text = (page: string) => page.replace(/<!--.*?-->/g, "").replace(/<[^>]+>/g, " ").replaceAll("&#x27;", "'").replace(/\s+/g, " ");

describe("the site while its database does not answer", () => {
  it("still shows papers, and does not call unknown comments none", async () => {
    for (const page of [await html(await (await import("../src/app/paper/[id]/(paper)/page")).default(params({ id: "9100" }))), await html(await (await import("../src/app/paper/[id]/pdf/page")).default({ ...params({ id: "9100" }), ...search() }))]) {
      expect(text(page)).toContain("The comments on this paper cannot be shown right now");
      expect(text(page)).not.toMatch(/No comments yet|not open yet|Sign in/);
    }
    const feed = await html(await (await import("../src/app/(home)/page")).default(search({ mentions: "1" })));
    expect(feed).toContain("<article");
    expect(feed).not.toMatch(/readers? ha(s|ve) starred/);
  });
  it("says that stars, follows and discussions are unknown where a list is made of them", async () => {
    const home = async (s: Record<string, string>) => text(await html(await (await import("../src/app/(home)/page")).default(search(s))));
    expect(await home({ sort: "starred" })).toContain("Stars cannot be counted right now");
    expect(await home({ sort: "trending" })).toContain("Stars and comments cannot be counted right now");
    expect(await home({ sort: "following" })).toContain("Whom you follow cannot be looked up right now");
    for (const s of [{ discussed: "1" }, { sort: "discussed" }] as Record<string, string>[]) expect(await home(s)).toContain("Discussions cannot be read right now");
    for (const s of [{ sort: "starred" }, { sort: "trending" }, { sort: "following" }, { sort: "discussed" }, { discussed: "1" }] as Record<string, string>[]) expect(await home(s)).not.toMatch(/No stars yet|No discussions yet|Nothing is trending|not open yet|No papers match|Has discussion 0/);
  });
  it("sends nobody to sign in, and says that a profile cannot be shown, not that it does not exist", async () => {
    const closed = [
      await (await import("../src/app/library/page")).default(search() as never), await (await import("../src/app/library/notes/page")).default(search()), await (await import("../src/app/notifications/page")).default(),
      await (await import("../src/app/u/[handle]/page")).default(params({ handle: "ana" }) as never), await (await import("../src/app/sign-in/page")).default(search()), await (await import("../src/app/sign-up/page")).default(search()), await (await import("../src/app/moderation/page")).default(),
    ];
    for (const page of closed) expect(text(await html(page))).toContain("holds accounts and comments is not answering");
    const file = await (await import("../src/app/library/export/route")).GET(new Request("https://x.test/library/export?as=bib"));
    expect([file.status, file.headers.get("retry-after")]).toEqual([503, "60"]);
  });
  it("says of anything a reader wants to store that nothing was saved", async () => {
    const { POST } = await import("../src/app/api/social/[action]/route");
    const r = await POST(new Request("https://x.test/api/social/star", { method: "POST", headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "same-origin" }, body: "{}" }), params({ action: "star" }) as never);
    expect([r.status, await r.json()]).toEqual([503, { ok: false, error: expect.stringContaining("nothing was saved") }]);
  });
});
