import {WEEKLY_BRIEF_URL} from "@/lib/frontier/weekly-brief";

/**
 * A sign-up card at the foot of a page: the free weekly email on Substack. It opens Substack in a new tab;
 * the site itself collects no email address here.
 */
export function WeeklyBriefLink({topic}: {topic: string}) {
  return <section aria-label="The Frontier Brief" className="pt-8">
    <a href={WEEKLY_BRIEF_URL} target="_blank" rel="noreferrer" className="no-ext card group flex flex-wrap items-center justify-between gap-4 px-6 py-5 transition-shadow hover:shadow-[inset_0_0_0_1px_var(--hairline-strong)] md:px-8">
      <div>
        <p className="eyebrow">The Frontier Brief</p>
        <p className="mt-1.5 max-w-2xl text-[15px] leading-6 text-muted">{topic}, plus the week&rsquo;s verified records and AI news, by email once a week. Free, on Substack. Every item links to its source.</p>
      </div>
      <span className="pill shrink-0 group-hover:shadow-[inset_0_0_0_1px_var(--muted)]">Get The Frontier Brief<span className="ext-icon" aria-hidden/><span className="sr-only"> (opens Substack in a new tab)</span></span>
    </a>
  </section>;
}
