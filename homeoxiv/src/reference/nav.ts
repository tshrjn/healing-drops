"use client";
import { useRouter } from "next/navigation";

/** Kept in one place so the pages can also run in the standalone preview, which has no server. */
export function useGo() {
  const router = useRouter();
  return (href: string) => router.push(href, { scroll: false });
}
/** Changes the address without loading the page again, so a rubric or a worksheet can be shared as a link. */
export const setAddress = (href: string) => {
  try { window.history.replaceState(null, "", href); } catch { /* Some browsers limit how often this may run. The tool works without it. */ }
};
/** The address as it is now. After Back, a page's props can still describe an earlier one. */
export const readAddress = (): Record<string, string> => Object.fromEntries(new URLSearchParams(window.location.search));
export const shareAddress = (href: string) => window.location.origin + href;
export const DATA_BASE = "/reference/";
