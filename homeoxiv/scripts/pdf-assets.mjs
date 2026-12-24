// Copies the fonts, character maps and decoders pdf.js loads on demand, so PDFs with unembedded fonts display correctly.
import { cpSync } from "node:fs";
for (const d of ["cmaps", "standard_fonts", "wasm"]) cpSync(`node_modules/pdfjs-dist/${d}`, `public/pdfjs/${d}`, { recursive: true });
