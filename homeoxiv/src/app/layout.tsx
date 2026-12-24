import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "@/components/link";
import { Suspense } from "react";
import { accountsOpen } from "@/auth/config";
import { AccountButton } from "@/auth/ui";
import { NavMenu, SignInLink } from "@/components/account";
import { BellLink, HeaderSearch, SearchBox, Shortcuts, ThemeToggle } from "@/components/client";
import { db } from "@/db";
import { BRAND } from "@/lib/brand";
import { unreadCount } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title: { default: `${BRAND.name}: ${BRAND.tagline}`, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
  openGraph: { siteName: BRAND.name, type: "website" },
  twitter: { card: "summary_large_image" },
};
// Pages show live counts and who is signed in. It also means a build never reads the database.
export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#fffaf0" }, { media: "(prefers-color-scheme: dark)", color: "#0f1729" }] };

// Runs before the first paint, so a dark page never flashes light.
const THEME = `try{var t=localStorage.getItem("theme")}catch(e){}document.documentElement.dataset.theme=t==="dark"||t==="light"?t:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"`;

function Wordmark() {
  const [head] = BRAND.name.split(BRAND.accent);
  return <Link href="/" className="flex shrink-0 items-center gap-2 font-display text-[1.3125rem] font-semibold tracking-tight" aria-label={`${BRAND.name} home`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/logo-mark.svg" alt="" width={28} height={28} className="size-7" /><span>{head}<span className="text-green">{BRAND.accent}</span></span>
  </Link>;
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const me = await getViewer();
  const unread = db && me ? await unreadCount(db, me.id) : 0;
  const links = [{ href: "/", label: "Papers" }, { href: "/remedies", label: "Remedies" }, { href: "/repertory", label: "Repertory" }, { href: "/newsletter", label: "Letter" }, { href: "/explore", label: "Explore" }, { href: "/library", label: "Library" }];
  const more = [...links, { href: "/compare", label: "Compare remedies" }, { href: "/notes", label: "Papers in plain words" }, { href: "/evidence", label: "What the evidence says" }, { href: "/about", label: "About" }, ...(me ? [{ href: `/u/${me.handle}`, label: "Your profile" }] : []), ...(me?.isAdmin ? [{ href: "/moderation", label: "Moderation" }] : [])];
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="btn btn-main fixed top-2 left-2 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
        <header className="z-30 border-b border-rule bg-paper md:sticky md:top-0">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 gap-y-2 px-4 py-2 sm:px-6 md:h-14 md:flex-nowrap md:gap-x-6 md:py-0">
            <Wordmark />
            <div className="order-last w-full md:order-none md:w-auto md:max-w-xl md:flex-1"><Suspense fallback={<SearchBox />}><HeaderSearch /></Suspense></div>
            <nav aria-label="Main" className="hidden items-center gap-1 lg:ml-auto lg:flex">{links.map((l) => <Link key={l.href} href={l.href} className="quiet">{l.label}</Link>)}</nav>
            <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
              <ThemeToggle />
              {me && <BellLink unread={unread} />}
              {me ? <AccountButton name={me.name} handle={me.handle} /> : <SignInLink />}
              <NavMenu links={more} />
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 outline-none sm:px-6">{children}</main>
        <footer className="border-t border-rule">
          <div className="mx-auto max-w-7xl space-y-3 px-4 py-8 text-sm text-soft sm:px-6">
            <p className="max-w-[80ch]"><strong className="text-ink">Not medical advice.</strong> This site describes published studies, including ones that found no effect. Talk to a qualified doctor before starting or stopping any treatment.</p>
            {!accountsOpen && <p>Accounts are not open yet. Starring, following and commenting are unavailable for now.</p>}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2"><span>{BRAND.name} is part of <a className="link" href={BRAND.parentUrl}>{BRAND.parent}</a>.</span><Link className="link" href="/about">How this site works</Link><Link className="link" href="/reference">Remedy and repertory reference</Link><Link className="link" href="/evidence">What the evidence says</Link><Link className="link" href="/corrections">Report a mistake</Link><Shortcuts /></div>
          </div>
        </footer>
      </body>
    </html>
  );
}
