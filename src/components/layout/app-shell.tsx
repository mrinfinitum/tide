import Link from "next/link";
import {AutoRefresh} from "./auto-refresh";
import {ThemeToggle} from "./theme-toggle";

// Threat-first navigation. Retired macro pages (today, guide, liquidity, housing, flows, bitcoin, research)
// remain routable but are no longer linked.
const links = [
  {href: "threat", label: "Threat"},
  {href: "news", label: "News"},
  {href: "ai", label: "AI capital"},
  {href: "energy", label: "Energy"},
  {href: "markets", label: "Markets"},
  {href: "economy", label: "Economy"},
];

export function AppShell({ children, active }: { children: React.ReactNode; active: string }) {
  return (
    <div className="mx-auto min-h-screen max-w-[1600px] px-2 pb-2 md:px-3 md:pb-3">
      <AutoRefresh/>
      {/* Phones: logo and theme toggle on the first row, every page link visible on a second row.
          Tablet and up: one sticky pill bar. */}
      <header className="z-20 pt-2 md:sticky md:top-3 md:pt-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-[24px] bg-surface/85 p-1.5 shadow-[inset_0_0_0_1px_var(--line)] backdrop-blur-md md:flex-nowrap md:rounded-full">
          <Link href="/threat" className="order-1 flex shrink-0 items-center gap-2 rounded-full py-1 pr-3 pl-1">
            <span aria-hidden className="accent-card grid h-7 w-7 place-items-center rounded-full text-[11px] font-semibold">T</span>
            <span className="text-[15px] font-semibold tracking-[-.04em]">TIDE</span>
          </Link>
          <nav className="order-3 grid w-full grid-cols-3 gap-1 md:order-2 md:flex md:w-auto md:min-w-0 md:flex-1 md:overflow-x-auto md:[scrollbar-width:none]" aria-label="Primary navigation">
            {links.map((link) => (
              <Link key={link.href} href={`/${link.href}`} aria-current={active === link.href ? "page" : undefined} className={`pill justify-center whitespace-nowrap !py-2 md:!py-1.5 ${active === link.href ? "pill-active" : "!bg-transparent !shadow-none text-muted hover:text-ink"}`}>{link.label}</Link>
            ))}
          </nav>
          <div className="order-2 flex shrink-0 items-center gap-2 md:order-3">
            <span className="eyebrow hidden lg:inline">Auto-refresh · 5 min</span>
            <ThemeToggle/>
          </div>
        </div>
      </header>
      <main className="mt-2 flex flex-col gap-2 md:mt-3 md:gap-3">{children}</main>
      <footer className="mt-2 flex flex-col gap-2 rounded-[28px] bg-surface px-6 py-7 text-xs text-muted md:mt-3 md:flex-row md:justify-between md:px-10">
        <p>TIDE provides analytical information, not financial advice, safety guarantees, or predictions.</p>
        <p className="uppercase tracking-[.09em]">Every story and observation is source-labeled</p>
      </footer>
    </div>
  );
}
