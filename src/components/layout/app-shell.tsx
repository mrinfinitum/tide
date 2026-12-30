import Link from "next/link";
import {AccountLink} from "@/components/account/account-link";
import {AccountButton} from "@/components/account/account-button";
import {CookieSettingsButton} from "./consent";
import {LogoLockup} from "@/components/brand/logo";
import {AutoRefresh} from "./auto-refresh";
import {ThemeToggle} from "./theme-toggle";
import {MobileNav} from "./mobile-nav";
import {GlobalSearch} from "./global-search";
import {HeaderAutoHide} from "./header-auto-hide";
import {FOOTER_GROUPS,PRIMARY_NAV} from "@/lib/frontier/nav";
import {SOCIAL_PROFILES} from "@/lib/frontier/social";
import {COPYRIGHT_LINE,LEGAL_LINKS} from "@/lib/frontier/legal";
import {turnstileSiteKey} from "@/lib/account/turnstile";
import {NewsletterSignup} from "@/components/newsletter/newsletter-signup";
import {NEWSLETTER_CONSENT,NEWSLETTER_HEADING} from "@/lib/newsletter/messages";

// Primary navigation: see lib/frontier/nav.ts.
const links = PRIMARY_NAV;


// overlay: the navigation floats over the page's first section (the home page photograph) instead of
// sitting above it, and is not sticky.
// Server-rendered pages read the server flag; the client-only error page simply leaves the account link out.
const ACCOUNTS_ON = process.env.ACCOUNTS_ENABLED === "1";
// The newsletter box shows once NEWSLETTER_ENABLED=1 (see src/lib/newsletter/config.ts). On the client-only error
// page these read as unset, so the box and the bot check are simply left out there.
const NEWSLETTER_ON = process.env.NEWSLETTER_ENABLED === "1";

export function AppShell({children, active, overlay = false}: {children: React.ReactNode; active: string; overlay?: boolean}) {
  return (
    <div className="relative mx-auto min-h-screen max-w-[2560px] px-3 pb-3 md:px-6">
      <AutoRefresh/>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-canvas">Skip to content</a>
      {/* Grouped pills: the logo, the page links in one tray, and the release links with the theme toggle.
          Tablets (md to lg) show the logo mark without its name and drop the Observatory link (the mark itself goes
          home), and the release links wait for xl, so the page links and the account button fit on one line. Phones: one row with the logo, the theme toggle and a menu button that opens the pages full screen (see
          MobileNav). It hides while scrolling down and comes back on scrolling up (see HeaderAutoHide). */}
      <HeaderAutoHide overlay={overlay}/>
      <header id="site-header" className={overlay
        ? "on-image absolute inset-x-3 top-3 z-20 px-3 pt-2 md:inset-x-6 md:px-5 md:pt-3"
        : "shell-header z-20 md:sticky md:top-0 md:bg-canvas/70 md:backdrop-blur-xl md:backdrop-saturate-150"}>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 md:flex-nowrap">
          <Link href="/" className="pill-group order-1 shrink-0 md:max-lg:[&_.logo-word]:hidden" aria-label="Frontier Drift, observatory home"><LogoLockup size={22}/></Link>
          <nav className="pill-group max-md:!hidden md:order-2 md:!flex md:flex-1 md:justify-start" aria-label="Primary navigation">
            {links.map((link) => (
              <Link key={link.key} href={link.href} aria-current={active === link.key ? "page" : undefined} className={`py-1.5 md:max-lg:!px-[.5em] lg:max-xl:!px-[.6em] ${link.key === "home" ? "md:max-lg:!hidden" : ""}`}>{link.label}</Link>
            ))}
          </nav>
          <div className="order-2 flex shrink-0 items-center gap-2 max-md:ml-auto md:order-3">
            <div className="pill-group max-xl:!hidden">
              <Link href="/releases#machine-readable">API</Link>
              <Link href="/releases">Latest release</Link>
            </div>
            <GlobalSearch/>
            {ACCOUNTS_ON&&<AccountButton/>}
            <ThemeToggle/>
          </div>
          <MobileNav active={active}/>
        </div>
      </header>
      <main id="main" className={overlay ? "flex flex-col gap-2 pt-3" : "flex flex-col gap-2"}>{children}</main>
      <footer className="card mt-3 p-6 text-sm md:p-10">
        {NEWSLETTER_ON ? <div className="mb-10"><NewsletterSignup turnstileSiteKey={turnstileSiteKey()}/></div>
          // Until the list is switched on, the same place says so plainly and links to the Brief's page. No form: an
          // address left here would never get a reply.
          : <section aria-labelledby="newsletter-heading" className="mb-10 grid gap-4 border-b hairline pb-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-10">
            <div>
              <h2 id="newsletter-heading" className="text-[17px] tracking-[-.01em] text-ink">{NEWSLETTER_HEADING}</h2>
              <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-muted">{NEWSLETTER_CONSENT}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-[var(--chip)] px-3 py-1.5 text-[13px] text-muted">Sign-up opens soon</span>
              <Link href="/brief" className="group inline-flex items-center gap-1.5 text-[13px] text-ink underline-offset-2 hover:underline">About the Brief <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span></Link>
            </div>
          </section>}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-[1.4fr_repeat(7,minmax(0,1fr))]">
          <div className="col-span-2 md:col-span-3 xl:col-span-1">
            <LogoLockup size={22}/>
            <p className="mt-4 max-w-sm text-[13px] leading-6 text-muted">A non-commercial public reference. Verified records cite their sources with retrieval times and hashes; 2045 entries are scenarios and forecasts, never observations. Not financial advice.</p>
          </div>
          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="eyebrow">{group.title}</p>
              <ul className="mt-3 space-y-1">{group.links.map(([label, href]) => <li key={href}><Link href={href} className="inline-block py-1 text-[13px] text-muted hover:text-ink">{label}</Link></li>)}</ul>
            </nav>
          ))}
          {/* The site's own social profiles: plain links that leave the site, so they open in a new tab like every
              other outside link. */}
          <nav aria-label="Follow Frontier Drift">
            <p className="eyebrow">Follow</p>
            <ul className="mt-3 space-y-1">{SOCIAL_PROFILES.map((profile) => <li key={profile.href}><a href={profile.href} target="_blank" rel="noopener" className="inline-block py-1 text-[13px] text-muted hover:text-ink">{profile.label}<span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul>
          </nav>
        </div>
        {/* Bottom line: the copyright, then the legal pages (LEGAL_LINKS), the analytics choice and the account link. */}
        <div className="mt-10 flex flex-col gap-3 border-t hairline pt-5 text-[12px] text-muted md:flex-row md:items-center md:justify-between">
          <p>{COPYRIGHT_LINE}. All rights reserved.</p>
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {LEGAL_LINKS.map((link) => <Link key={link.href} href={link.href} className="inline-block py-1 hover:text-ink">{link.label}</Link>)}
            <CookieSettingsButton/>{ACCOUNTS_ON&&<AccountLink/>}
          </nav>
        </div>
      </footer>
    </div>
  );
}
