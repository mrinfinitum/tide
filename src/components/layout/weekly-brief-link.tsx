import Link from "next/link";
import {WEEKLY_BRIEF_PATH} from "@/lib/frontier/weekly-brief";

/** A sign-up card at the foot of a page, leading to the Frontier Brief page and its form. */
export function WeeklyBriefLink({topic}: {topic: string}) {
  return <section aria-label="The Frontier Brief" className="pt-8">
    <Link href={WEEKLY_BRIEF_PATH} className="card group flex flex-wrap items-center justify-between gap-4 px-6 py-5 transition-shadow hover:shadow-[inset_0_0_0_1px_var(--hairline-strong)] md:px-8">
      <div>
        <p className="eyebrow">The Frontier Brief</p>
        <p className="mt-1.5 max-w-2xl text-[15px] leading-6 text-muted">{topic}, plus the week&rsquo;s verified records and AI news, by email once a week. Free. Every item links to its source.</p>
      </div>
      <span className="pill shrink-0 group-hover:shadow-[inset_0_0_0_1px_var(--muted)]">Get The Frontier Brief <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">→</span></span>
    </Link>
  </section>;
}
