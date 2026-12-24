import type { NextConfig } from "next";

const config: NextConfig = {
  // The seed catalogue is read at run time, so it has to be shipped with the server functions.
  outputFileTracingIncludes: { "/**": ["./data/papers.ndjson"] },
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
  }],
};
export default config;
