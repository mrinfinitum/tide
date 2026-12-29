import type { MetricDatum } from "@/lib/types/domain";
import type { IndicatorGuide } from "@/lib/economy/indicator-guide";
import { Sparkline } from "./sparkline";
import { CompanyMark, companySlug } from "@/components/brand/company-mark";

const arrow = { up: "↑", down: "↓", flat: "→" } as const;
const dot = { positive: "bg-sea", negative: "bg-rust", neutral: "bg-muted" } as const;

/**
 * guides: plain-English notes keyed by card id, shown in a closed "About this indicator" panel beside the source.
 * logos: put the company's logo before each card's title (for cards named after companies, such as SEC filers).
 * Reading order: title, figure, sparkline, state and change on one line, context, then source at the foot.
 */
export function MetricGrid({ metrics, columns = 4, guides, logos = false }: { metrics: MetricDatum[]; columns?: 3 | 4; guides?: Readonly<Record<string, IndicatorGuide>>; logos?: boolean }) {
  return (
    <div className={`grid gap-2 sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
      {metrics.map((m) => {
        const logo = logos && companySlug(m.label);
        const source = m.source
          ? <span className="t-source">{m.source} · {m.observedAt}</span>
          // No source means no live observation reached this card: say so rather than let a seed value pass as live.
          : <span className="t-source !text-rust" title="No stored observation with a source and date backs this value">No live source · not verified</span>;
        return <article key={m.id} className="card flex min-h-52 flex-col p-5 md:p-6">
          <div className="flex min-h-10 items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="t-title flex items-center gap-3">{logo ? <CompanyMark name={m.label} slug={logo} size="md"/> : <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot[m.tone]}`}/>}{m.label}</h3>
              {m.freshness && m.freshness !== "fresh" && <p className={`t-status mt-2 ${m.freshness === "stale" ? "text-rust" : "text-muted"}`}>{m.freshness}</p>}
            </div>
            <span aria-hidden="true" className={`number -mt-0.5 shrink-0 leading-none ${m.direction === "flat" ? "text-xl text-muted" : `text-2xl ${m.tone}`}`}>{arrow[m.direction]}</span>
          </div>
          <p className="number mt-5 text-[2.6rem] leading-none">{m.value}</p>
          {m.spark && <Sparkline spark={m.spark} className="mt-4"/>}
          <p className="mt-4 flex flex-wrap items-baseline gap-x-2.5 gap-y-1"><span className={`t-status ${m.tone}`}>{m.trend}</span>{m.change && <span className="font-mono text-[12.5px] text-muted">{m.change}</span>}</p>
          {m.context && <p className="mt-2.5 text-sm leading-6 text-muted">{m.context}</p>}
          <div className="mt-auto pt-5">
            {guides?.[m.id] ? <GuideNotes guide={guides[m.id]} source={source}/> : <p className="border-t border-[var(--hairline)] pt-3">{source}</p>}
          </div>
        </article>;
      })}
    </div>
  );
}

export function GuideNotes({ guide, source }: { guide: IndicatorGuide; source: React.ReactNode }) {
  return <details className="group border-t border-[var(--hairline)] pt-3 text-sm">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
      {source}<span className="flex shrink-0 items-center gap-1.5 text-[12.5px] font-medium text-muted hover:text-[var(--ink)]">About<span className="sr-only"> this indicator</span><span aria-hidden className="transition-transform group-open:rotate-180">⌄</span></span>
    </summary>
    <dl className="mt-3 grid gap-3 leading-6">
      <div><dt className="eyebrow">What it measures</dt><dd className="mt-0.5">{guide.measures}</dd></div>
      <div><dt className="eyebrow">Why it matters</dt><dd className="mt-0.5">{guide.why}</dd></div>
      <div><dt className="eyebrow">Its color</dt><dd className="mt-0.5 text-muted">{guide.color}</dd></div>
      <div><dt className="eyebrow">Published by</dt><dd className="mt-0.5 text-muted">{guide.publisher} · {guide.cadence}
        {guide.series && <> · <a href={guide.series.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[var(--ink)]">{guide.series.label}</a></>}</dd></div>
    </dl>
  </details>;
}
