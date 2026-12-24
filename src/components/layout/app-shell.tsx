import Link from "next/link";
import {LogoLockup} from "@/components/brand/logo";
import {AutoRefresh} from "./auto-refresh";
import {ThemeToggle} from "./theme-toggle";

// Primary navigation. The economic signal pages (AI capital, energy, markets, economy) stay live and are
// linked from the footer and the observatory; retired macro pages remain routable but unlinked.
const links = [
  {href: "/", key: "home", label: "Observatory"},
  {href: "/records", key: "records", label: "Records"},
  {href: "/horizon-2045", key: "horizon", label: "Forecast"},
  {href: "/tracker", key: "tracker", label: "Tracker"},
  {href: "/threat", key: "threat", label: "Threat"},
  {href: "/news", key: "news", label: "News"},
];

const footerGroups = [
  {title: "Index", links: [["Records", "/records"], ["Taxonomy", "/taxonomy"], ["Releases", "/releases"], ["Forecast to 2045", "/horizon-2045"]]},
  {title: "Live signals", links: [["Threat index", "/threat"], ["News desk", "/news"], ["Tracker", "/tracker"], ["AI capital", "/ai"], ["Energy", "/energy"], ["Markets", "/markets"], ["Economy", "/economy"]]},
  {title: "Machine-readable", links: [["llms.txt", "/llms.txt"], ["Latest release JSON", "/api/v1/releases/latest.json"], ["did.json", "/.well-known/did.json"], ["Sitemap", "/sitemap.xml"]]},
] as const;

export function AppShell({children, active}: {children: React.ReactNode; active: string}) {
  return (
    <div className="mx-auto min-h-screen max-w-[1440px] px-3 pb-3 md:px-6">
      <AutoRefresh/>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-canvas">Skip to content</a>
      {/* Grouped pills: the logo, the page links in one tray, and the release links with the theme toggle.
          Phones: logo and toggle on the first row, every page link visible below. */}
      <header className="z-20 bg-canvas/85 pt-3 backdrop-blur-md md:sticky md:top-0 md:pt-0">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 md:flex-nowrap">
          <Link href="/" className="pill-group order-1 shrink-0" aria-label="Frontier Drift, observatory home"><LogoLockup size={22}/></Link>
          <nav className="pill-group order-3 !grid w-full grid-cols-3 md:order-2 md:!flex md:w-auto md:flex-1 md:justify-start" aria-label="Primary navigation">
            {links.map((link) => (
              <Link key={link.key} href={link.href} aria-current={active === link.key ? "page" : undefined} className="py-2 text-center md:py-1.5">{link.label}</Link>
            ))}
          </nav>
          <div className="order-2 flex shrink-0 items-center gap-2 md:order-3">
            <div className="pill-group max-lg:!hidden">
              <Link href="/releases#machine-readable">API</Link>
              <Link href="/releases">Latest release</Link>
            </div>
            <ThemeToggle/>
          </div>
        </div>
      </header>
      <main id="main" className="flex flex-col gap-2">{children}</main>
      <footer className="card mt-3 p-6 text-sm md:p-10">
        <div className="grid gap-10 md:grid-cols-[1.3fr_repeat(3,1fr)]">
          <div>
            <LogoLockup size={22}/>
            <p className="mt-4 max-w-sm text-[13px] leading-6 text-muted">A non-commercial public reference. Verified records cite their sources with retrieval times and hashes; 2045 entries are scenarios and forecasts, never observations. Not financial advice.</p>
          </div>
          {footerGroups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="eyebrow">{group.title}</p>
              <ul className="mt-3 space-y-1">{group.links.map(([label, href]) => <li key={href}><Link href={href} className="inline-block py-1 text-[13px] text-muted hover:text-ink">{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </footer>
    </div>
  );
}
