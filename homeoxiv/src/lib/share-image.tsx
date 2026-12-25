import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND } from "./brand";

export const size = { width: 1200, height: 630 };

/** The picture shown when a page is shared. It carries the same labels as the card, so a retraction travels with the link. */
export async function shareImage({ title, kicker, tags = [], caution, footer, warning }: { title: string; kicker?: string; /** Beside the kicker, in one plain colour. */ tags?: string[]; /** Before them, in the colour of a warning. */ caution?: string; footer: string; warning?: string }) {
  const font = (family: string) => readFile(join(process.cwd(), "node_modules/@fontsource", family, "files", `${family}-latin-600-normal.woff`));
  const [display, sans] = await Promise.all([font("fraunces"), font("plus-jakarta-sans")]);
  const [head] = BRAND.name.split(BRAND.accent), text = title.length > 170 ? `${title.slice(0, 168).replace(/\s+\S*$/, "")}...` : title;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#fffaf0", color: "#14213d", padding: "56px 64px", fontFamily: "Sans", borderBottom: "14px solid #13773a" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18, fontSize: 28 }}>
        {warning && <span style={{ background: "#a3341f", color: "#fffaf0", padding: "6px 16px", borderRadius: 8 }}>{warning}</span>}{kicker && <span>{kicker}</span>}{caution && <span style={{ background: "#fbe6df", color: "#a3341f", padding: "6px 16px", borderRadius: 8 }}>{caution}</span>}{tags.map((t) => <span key={t} style={{ background: "#f8efdd", color: "#3d485e", padding: "6px 16px", borderRadius: 8 }}>{t}</span>)}
      </div>
      <div style={{ display: "flex", fontFamily: "Display", fontSize: text.length > 110 ? 50 : text.length > 60 ? 60 : 72, lineHeight: 1.18 }}>{text}</div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40, fontSize: 26, color: "#3d485e" }}>
        <span style={{ display: "flex", flex: 1, flexDirection: "column" }}><span>{footer}</span><span style={{ color: "#a3341f" }}>Not medical advice</span></span><span style={{ display: "flex", fontFamily: "Display", fontSize: 40, color: "#14213d" }}>{head}<span style={{ color: "#13773a" }}>{BRAND.accent}</span></span>
      </div>
    </div>,
    // An hour, because a retraction has to reach the picture too.
    { ...size, headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" }, fonts: [{ name: "Display", data: display, weight: 600 }, { name: "Sans", data: sans, weight: 600 }] },
  );
}
