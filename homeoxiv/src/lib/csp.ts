/** Only scripts that carry this page's nonce run, so text a reader writes can never become code. */
export function policy(nonce: string): string {
  const dev = process.env.NODE_ENV === "development";
  const google = process.env.AUTH_GOOGLE === "1" ? ["https://accounts.google.com", process.env.NEON_AUTH_BASE_URL && new URL(process.env.NEON_AUTH_BASE_URL).origin] : [];
  return Object.entries({
    "default-src": ["'self'"],
    // The PDF reader decodes some images with WebAssembly.
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", "'wasm-unsafe-eval'", dev && "'unsafe-eval'"],
    "style-src": ["'self'", "'unsafe-inline'"],
    // Figures come from the open PMC bucket, and profile pictures from Google.
    "img-src": ["'self'", "data:", "blob:", "https://pmc-oa-opendata.s3.amazonaws.com", "https://*.googleusercontent.com"],
    "font-src": ["'self'", "data:"], "worker-src": ["'self'", "blob:"], "connect-src": ["'self'", dev && "ws:"],
    "form-action": ["'self'", ...google], "frame-ancestors": ["'self'"], "base-uri": ["'none'"], "object-src": ["'none'"],
  }).map(([k, v]) => `${k} ${v.filter(Boolean).join(" ")}`).join("; ");
}
