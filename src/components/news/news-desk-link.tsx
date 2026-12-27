import Link from "next/link";

/**
 * Where a topic page's news used to be: one link to the news desk, filtered to the topic where the desk has one.
 * All stories live on the news desk, so a page about the economy, energy or the arts carries no story list of its own.
 */
export function NewsDeskLink({href, topic, label}: {href: string; topic: string; label: string}) {
  return <section aria-label={`${topic} news`} className="pt-8">
    <Link href={href} className="card group flex flex-wrap items-center justify-between gap-4 px-6 py-5 transition-shadow hover:shadow-[inset_0_0_0_1px_var(--hairline-strong)] md:px-8">
      <div>
        <p className="eyebrow">From the news desk</p>
        <p className="mt-1.5 text-[15px] leading-6 text-muted">{topic} stories are on the news desk, each with its publisher and time.</p>
      </div>
      <span className="pill shrink-0 group-hover:shadow-[inset_0_0_0_1px_var(--muted)]">{label} →</span>
    </Link>
  </section>;
}
