"use client";
import "./globals.css";
import Failed from "./error";

/** Stands in for the whole page, header included, when even that could not be made. */
export default function Down(props: React.ComponentProps<typeof Failed>) {
  return <html lang="en-GB"><body><title>This page did not load</title><main className="px-4"><Failed {...props} /></main></body></html>;
}
