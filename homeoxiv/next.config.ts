import type { NextConfig } from "next";
import { REFERENCE_REVIEWED, REFERENCE_SECTIONS } from "./src/reference/release";

const config: NextConfig = {
  // The seed catalogue is read at run time, so it has to be shipped with the server functions.
  outputFileTracingIncludes: { "/**": ["./data/papers.ndjson"], "/**/opengraph-image*": ["./node_modules/@fontsource/{fraunces,plus-jakarta-sans}/files/*-latin-600-normal.woff"] },
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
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
