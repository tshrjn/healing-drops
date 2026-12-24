"use client";
import { useRouter } from "next/navigation";

/** Kept in one place so the pages can also run in the standalone preview, which has no server. */
export function useGo() {
  const router = useRouter();
  return (href: string) => router.push(href, { scroll: false });
}
/** Changes the address without loading the page again, so a rubric or a worksheet can be shared as a link. */
export const setAddress = (href: string) => window.history.replaceState(null, "", href);
export const shareAddress = (href: string) => window.location.origin + href;
export const DATA_BASE = "/reference/";
