import { catalog } from "@/lib/catalog";

/** Asked before anything is sent, so that a database that is down gives an error status and no search engine keeps the page. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  await catalog.ready();
  return children;
}
