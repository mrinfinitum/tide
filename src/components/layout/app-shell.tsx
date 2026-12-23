import Link from "next/link";
import {AutoRefresh} from "./auto-refresh";
import {ThemeToggle} from "./theme-toggle";

// Threat-first navigation. Retired macro pages (today, guide, liquidity, housing, flows, bitcoin, research)
// remain routable but are no longer linked.
const links = [
  {href: "threat", label: "threat"},
  {href: "news", label: "news"},
  {href: "ai", label: "ai capital"},
  {href: "energy", label: "energy"},
  {href: "markets", label: "markets"},
  {href: "economy", label: "economy"},
];

export function AppShell({ children, active }: { children: React.ReactNode; active: string }) {
  return (
    <div className="mx-auto min-h-screen max-w-[1600px] bg-paper">
      <AutoRefresh/>
      <header className="border-b hairline px-5 md:px-10">
        <div className="flex h-20 items-center justify-between gap-8">
          <Link href="/threat" className="flex items-baseline gap-3" aria-label="TIDE home">
            <span className="text-[22px] font-semibold tracking-[-.08em]">TIDE</span>
            <span className="eyebrow hidden sm:inline">AI Threat Intelligence</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle/>
            <div className="eyebrow hidden text-right sm:block">Private dashboard<br/><span className="text-ink">Auto-refresh · 5 min</span></div>
          </div>
        </div>
        <nav className="flex gap-6 overflow-x-auto pb-4" aria-label="Primary navigation">
          {links.map((link) => (
            <Link key={link.href} href={`/${link.href}`} className={`eyebrow whitespace-nowrap pb-1 transition-colors hover:text-ink ${active === link.href ? "border-b border-ink text-ink" : ""}`}>{link.label}</Link>
          ))}
        </nav>
      </header>
      <main className="flex flex-col">{children}</main>
      <footer className="mx-5 flex flex-col gap-2 border-t hairline py-8 text-xs text-muted md:mx-10 md:flex-row md:justify-between">
        <p>TIDE provides analytical information, not financial advice, safety guarantees, or predictions.</p>
        <p className="font-mono uppercase tracking-wider">Every story and observation is source-labeled</p>
      </footer>
    </div>
  );
}
