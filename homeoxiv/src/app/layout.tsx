import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "@/components/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { accountsOpen } from "@/auth/config";
import { AccountButton } from "@/auth/ui";
import { MainNav, NavMenu, SignInLink } from "@/components/account";
import { BellLink, Landing, ThemeToggle } from "@/components/client";
import { Palette, Shortcuts } from "@/components/palette";
import { Progress } from "@/components/progress";
import { HeaderSearch, PhoneSearch, SearchBox } from "@/components/search";
import { NO_SCRIPT } from "@/lib/no-script";
import { BRAND } from "@/lib/brand";
import { canUseAccounts, isAway, liveDb } from "@/lib/live";
import { unreadCount } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title: { default: `${BRAND.name}: ${BRAND.tagline}`, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
  // "./" is the path of the page itself, without what stands after a "?".
  openGraph: { siteName: BRAND.name, type: "website", url: "./" },
  twitter: { card: "summary_large_image" },
};
// Pages show live counts and who is signed in. It also means a build never reads the database.
export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#fffaf0" }, { media: "(prefers-color-scheme: dark)", color: "#0f1729" }] };

// Runs before the first paint, so a dark page never flashes light.
const THEME = `try{var t=localStorage.getItem("theme")}catch(e){}document.documentElement.dataset.theme=t==="dark"||t==="light"?t:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"`;

function Wordmark() {
  const [head] = BRAND.name.split(BRAND.accent);
  return <Link href="/" className="flex shrink-0 items-center gap-2 py-1.5 font-display text-xl max-[22.5rem]:gap-1 max-[22.5rem]:text-lg font-semibold tracking-tight" aria-label={`${BRAND.name} home`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/logo-mark.svg" alt="" width={28} height={28} className="size-7 dark:brightness-[1.7]" /><span>{head}<span className="text-green">{BRAND.accent}</span></span>
  </Link>;
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  // The page says so when something is down. The header stays, so that the reader can go elsewhere.
  const down = (e: unknown) => { console.error("the header could not tell who is signed in", e); return null; };
  const [db, away, open] = [await liveDb(), await isAway(), await canUseAccounts()];
  const [me, nonce] = [await getViewer().catch(down), (await headers()).get("x-nonce") ?? undefined];
  const unread = db && me ? await unreadCount(db, me.id).catch(down) ?? 0 : 0;
  const links = [{ href: "/", label: "Papers" }, { href: "/remedies", label: "Remedies" }, { href: "/repertory", label: "Repertory" }, { href: "/people", label: "People" }, { href: "/explore", label: "Explore" }, { href: "/library", label: "Library" }];
  const more = [...links, { href: "/institutions", label: "Institutions" }, { href: "/newsletter", label: "Letter" }, { href: "/compare", label: "Compare remedies" }, { href: "/notes", label: "Papers in plain words" }, { href: "/evidence", label: "What the evidence says" }, { href: "/about", label: "About" }, ...(me ? [{ href: `/u/${me.handle}`, label: "Your profile" }] : []), ...(me?.isAdmin ? [{ href: "/moderation", label: "Moderation" }] : [])];
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head><script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body className="flex min-h-dvh flex-col" data-accounts={open ? "open" : undefined}>
        <noscript><style>{NO_SCRIPT}</style></noscript>
        <Suspense><Progress /></Suspense><Landing />
        <a href="#main" className="btn btn-main fixed top-2 left-2 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
        <header className="sticky top-0 z-30 border-b border-rule bg-paper">
          <div className="mx-auto flex h-14 max-w-(--page) items-center gap-x-2 px-4 sm:px-6 md:gap-x-6">
            <Wordmark />
            <div className="hidden max-w-xl flex-1 md:block"><Suspense fallback={<SearchBox />}><HeaderSearch /></Suspense></div>
            <MainNav links={links} />
            <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
              <Suspense><PhoneSearch /></Suspense>
              <span className="max-sm:hidden"><ThemeToggle /></span>
              {me && <BellLink unread={unread} />}
              {me ? <AccountButton name={me.name} handle={me.handle} /> : !away && <SignInLink />}
              <NavMenu links={more} />
            </div>
          </div>
        </header>
        {away && <p role="status" className="border-b border-rule bg-sunk px-4 py-2 text-center text-sm text-soft">Accounts, stars and comments are unavailable right now. You can still read, search and cite papers.</p>}
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-(--page) flex-1 px-4 pb-16 outline-none sm:px-6">{children}</main>
        <footer className="border-t border-rule">
          <div className="mx-auto max-w-(--page) space-y-3 px-4 py-8 text-sm text-soft sm:px-6">
            <p className="max-w-[80ch]"><strong className="text-ink">Not medical advice.</strong> This site is published by {BRAND.publisher}. It describes published studies, including ones that found no effect. Talk to a qualified doctor before starting or stopping any treatment.</p>
            {!accountsOpen && <p>Accounts are not open yet. Starring, following and commenting are unavailable for now.</p>}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pointer-coarse:gap-y-0 pointer-coarse:leading-11"><span>{BRAND.name} is part of <a className="link pointer-coarse:py-3.5" href={BRAND.parentUrl}>{BRAND.parent}</a>.</span><Link className="link pointer-coarse:py-3.5" href="/about">How this site works</Link><Link className="link pointer-coarse:py-3.5" href="/institutions">Institutions</Link><Link className="link pointer-coarse:py-3.5" href="/newsletter">The letter</Link><Link className="link pointer-coarse:py-3.5" href="/reference">Remedy and repertory reference</Link><Link className="link pointer-coarse:py-3.5" href="/evidence">What the evidence says</Link><Link className="link pointer-coarse:py-3.5" href="/corrections">Report a mistake</Link><Shortcuts /></div>
          </div>
        </footer>
        <Palette pages={[...more, ...(me ? [{ href: "/library/notes", label: "Your notes" }, { href: "/notifications", label: "Notifications" }] : [])]} />
      </body>
    </html>
  );
}
