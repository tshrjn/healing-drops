import { XMLParser, XMLValidator } from "fast-xml-parser";
import { describe, expect, it } from "vitest";
import { cardOf } from "../src/lib/card";
import { memoryCatalog } from "../src/lib/catalog/memory";
import { about, rss } from "../src/lib/rss";
import { fixturePapers } from "./fixtures/papers";

const from = memoryCatalog(fixturePapers);
const read = async (r: Response) => { const text = await r.text(); expect(XMLValidator.validate(text)).toBe(true); return { text, channel: new XMLParser({ isArray: (n) => n === "item" }).parse(text).rss.channel }; };

describe("RSS", () => {
  it("lists the newest papers first, without passing mentions on the home feed, and marks retractions", async () => {
    const r = await rss({ title: "New", path: "/", from }), { channel } = await read(r);
    expect(r.headers.get("content-type")).toBe("application/rss+xml; charset=utf-8");
    expect(channel.item.map((i: { link: string }) => i.link.match(/\d+$/)![0])).toEqual((await from.list({ sort: "new", about: true })).items.map((p) => p.id));
    expect(channel.item.find((i: { link: string }) => i.link.endsWith("9005")).title).toBe("[Retracted] Retracted: warts and 100% dilution");
    expect(channel.item[0].pubDate).toBe("Fri, 10 Jan 2025 00:00:00 GMT");
    expect(channel.description).toContain("Not medical advice");
  });
  it("holds everything of one person or place", async () => {
    const { channel } = await read(await rss({ title: "Beta", path: "/institution/beta-hospital", scope: { institution: "beta-hospital" }, from }));
    expect(channel.item).toHaveLength(3);
    expect(channel.link).toMatch(/\/institution\/beta-hospital$/);
  });
  it("escapes markup and drops characters that XML does not allow", async () => {
    const odd = memoryCatalog([{ ...fixturePapers[0], title: "A <b>bold</b> & \"quoted\"\u0000\u000b title ]]>" }]);
    const { text, channel } = await read(await rss({ title: "<T> & co", path: "/", from: odd }));
    expect(text).not.toMatch(/<b>|\u0000|\u000b/);
    expect(channel.title).toBe("<T> & co");
  });
  it("says what kind of study it is and that an AI wrote the summary", () => {
    expect(about(cardOf(fixturePapers[3]))).toMatch(/^Systematic review, .*Fixture Journal\. AI-generated summary, not medical advice: FIXTURE/);
    expect(about(cardOf(fixturePapers[2]))).toMatch(/^Case report, no comparison group/);
  });
});
