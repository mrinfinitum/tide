import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";

export const metadata: Metadata = {title: "Page not found", robots: {index: false}};

export default function NotFound() {
  return <AppShell active="">
    <section className="card relative overflow-hidden px-6 py-16 text-center md:px-12 md:py-24">
      <p className="eyebrow">Error 404</p>
      <h1 className="display mt-5 text-[clamp(2.6rem,6.4vw,5.5rem)] leading-[.98]">Not on the record.</h1>
      <p className="mx-auto mt-5 max-w-md text-[15px] leading-7 text-muted">There is no page at this address. Record IDs and taxonomy codes never disappear, so if you followed a record link, check the ID or search for it.</p>
      <form action="/records#list" method="get" role="search" className="mx-auto mt-8 flex max-w-md gap-2">
        <label htmlFor="nf-q" className="sr-only">Search records</label>
        <input id="nf-q" name="q" type="search" placeholder="Record ID, agent, model…" className="min-w-0 flex-1 rounded-[10px] bg-raised px-4 py-2.5 text-sm text-ink outline-none placeholder:text-muted focus:shadow-[inset_0_0_0_1px_var(--ink)]"/>
        <button type="submit" className="pill pill-active cursor-pointer">Search</button>
      </form>
      <nav aria-label="Popular pages" className="mt-8 flex flex-wrap justify-center gap-2 text-[13px]">
        {([["Observatory", "/"], ["Records", "/records"], ["Forecast to 2045", "/horizon-2045"], ["Threat index", "/threat"], ["Scenes from 2045", "/gallery"]] as const).map(([label, href]) =>
          <Link key={href} href={href} className="pill">{label}</Link>)}
      </nav>
    </section>
  </AppShell>;
}
