import type { NextConfig } from "next";
import { REFERENCE_REVIEWED, REFERENCE_SECTIONS } from "./src/reference/release";

const config: NextConfig = {
  // The seed catalogue is read at run time, so it has to be shipped with the server functions.
  outputFileTracingIncludes: { "/**": ["./data/papers.ndjson", "./data/sources.json", "./data/references.tsv"], "/**/opengraph-image*": ["./node_modules/@fontsource/{fraunces,plus-jakarta-sans}/files/*-latin-600-normal.woff"] },
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  // Google Scholar and reference managers read the tags in the head and do not run scripts, so those are never streamed in later.
  htmlLimitedBots: /.*/,
  // Part of every cache key, so a new version never reads what an old one kept.
  env: { BUILD_STAMP: process.env.VERCEL_GIT_COMMIT_SHA ?? new Date().toISOString() },
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ],
  },
  // The repertory is 7 MB of files that change only with a release, so browsers may keep them for a day.
  { source: "/reference/repertory/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] },
  ...(REFERENCE_REVIEWED ? [] : [{ source: `/:section(${REFERENCE_SECTIONS.join("|")})/:rest*`, headers: [{ key: "X-Robots-Tag", value: "noindex" }] }]),
  ],
};
export default config;
