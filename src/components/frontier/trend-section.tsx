import {buildTrendCharts,type TrendSeries} from "@/lib/frontier/trend-chart";
import {trendFreshness,type TrendFreshness} from "@/lib/frontier/trend-freshness";
import {TrendChartView} from "./trend-chart-view";

function FreshnessLine({freshness}: {freshness: TrendFreshness}) {
  if (freshness.status === "stale") return <div role="note" className="mt-4 rounded-lg border border-[color-mix(in_srgb,var(--rust)_45%,transparent)] bg-[color-mix(in_srgb,var(--rust)_8%,var(--surface))] px-4 py-3 text-[13px] leading-5">
    <p className="flex items-center gap-2 font-medium text-rust"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-rust"/>Stale data · {freshness.label}</p>
    <p className="mt-1 text-muted">{freshness.detail}</p>
  </div>;
  return <div className="mt-3 text-[12px] leading-5">
    <p className="flex items-center gap-2 text-ink"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--chart-measured)]"/>{freshness.label}</p>
    <p className="pl-3.5 text-muted">{freshness.detail}</p>
  </div>;
}

function TrendCard({series, now, nowMs}: {series: TrendSeries; now: number; nowMs: number}) {
  const freshness = trendFreshness(series, nowMs);
  // Height grows with width (360px on a phone, 560px on a very wide screen): the axes run to the 2045 projection, so they need room.
  const charts = buildTrendCharts(series, {now, height: (width) => Math.min(560, Math.max(360, 280 + width * 0.2))});
  const desktop = charts[2];
  const crossings = desktop.thresholds.filter((t) => t.crossing !== null);
  return <article id={`trend-${series.key}`} className="card flex scroll-mt-24 flex-col p-5 md:p-7">
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-10">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="text-xl leading-snug tracking-[-.02em] md:text-2xl">{series.title}</h3>
          <p className="mono text-[13px] text-scenario">{desktop.rate}</p>
        </div>
        {series.recentPace&&<p className="mono mt-1 text-[12px] text-muted">{series.recentPace.text} · <a href={series.sources[series.recentPace.source].uri} target="_blank" rel="noreferrer" className="underline underline-offset-2">source</a></p>}
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">{series.question}</p>
        <FreshnessLine freshness={freshness}/>
        <div className="mt-5">
          <TrendChartView charts={charts} label={`${series.title}: ${freshness.status === "stale" ? `Stale data, ${freshness.label.toLowerCase()}. ` : ""}${desktop.summary} Sourced observations in teal, projection in amber with a 95% band for the fitted trend.`}/>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-muted">
          <span className="inline-flex items-center gap-2"><span aria-hidden className="h-2 w-2 rounded-full bg-[var(--chart-measured)]"/>Sourced observation</span>
          {series.observations.some((o) => o.excluded) && <span className="inline-flex items-center gap-2"><span aria-hidden className="h-2 w-2 rounded-full border-[1.5px] border-[var(--chart-measured)]"/>Shown, not fitted</span>}
          <span className="inline-flex items-center gap-2"><span aria-hidden className="h-0.5 w-4 rounded bg-[var(--chart-projected)]"/>If the trend held</span>
          <span className="inline-flex items-center gap-2"><span aria-hidden className="h-2.5 w-4 rounded-sm bg-[var(--chart-projected)] opacity-25"/>95% band for the trend</span>
        </div>
      </div>
      <aside className="flex flex-col gap-5 border-t hairline pt-5 text-sm lg:border-t-0 lg:border-l lg:pt-1 lg:pl-8">
        {crossings.length > 0 && <div>
          <p className="eyebrow">If the trend held</p>
          <ul className="mt-3 space-y-3">{crossings.map((t) => <li key={t.label} className="flex items-baseline gap-3">
            <span className="number text-[1.6rem] leading-none text-ink">{Math.floor(t.crossing!)}</span>
            <span className="leading-snug text-muted">{t.label}<span className="mono block text-[11px] text-dim">{t.value}</span></span>
          </li>)}</ul>
        </div>}
        <div>
          <p className="eyebrow">By 2045</p>
          <p className="mt-2 text-[15px] leading-snug text-scenario">{desktop.at2045}</p>
          <p className="mt-1 text-[12px] leading-5 text-muted">{desktop.beyondData ? "Far beyond anything measured. A number this size mostly shows that the trend must bend first." : "Where the fitted curve sits in 2045."}</p>
        </div>
        <p className="leading-6 text-muted"><span className="eyebrow mr-2">Caveat</span>{series.caveat}</p>
      </aside>
    </div>
    <details className="mt-4 border-t hairline pt-4">
      <summary className="cursor-pointer text-sm text-muted">Data, fit and sources</summary>
      <p className="mt-3 text-sm text-muted">{desktop.summary} Every observation below is as its source states it; the projection is computed from them and nothing else.</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <caption className="sr-only">{series.title}: sourced observations</caption>
          <thead><tr className="border-b hairline"><th scope="col" className="eyebrow py-2 pr-4 font-medium">Observation</th><th scope="col" className="eyebrow py-2 pr-4 font-medium">Date</th><th scope="col" className="eyebrow py-2 pr-4 font-medium">Value</th><th scope="col" className="eyebrow py-2 font-medium">Source</th></tr></thead>
          <tbody>{series.observations.map((o, i) => <tr key={`${o.label}-${o.date}`} className="border-b hairline last:border-0">
            <td className="py-2 pr-4">{o.label}{o.excluded && <span className="block text-[12px] text-muted">Not fitted: {o.excluded}</span>}</td>
            <td className="mono py-2 pr-4 text-[12px]">{o.date}</td>
            <td className="mono py-2 pr-4 text-[12px]">{desktop.points[i].value}</td>
            <td className="py-2"><a href={series.sources[o.source].uri} target="_blank" rel="noreferrer" className="text-link">{series.sources[o.source].publisher}</a></td>
          </tr>)}</tbody>
        </table>
      </div>
      <ul className="mt-4 space-y-2">{series.sources.map((source) => <li key={source.uri} className="text-[13px] leading-5">
        <a href={source.uri} target="_blank" rel="noreferrer" className="hover:underline">{source.title}</a>
        <span className="mono block text-[11px] text-muted" title={source.content_hash}>{source.publisher} · {source.published} · retrieved {source.retrieved_at.slice(0, 10)} · sha256 {source.content_hash.slice(0, 10)}…</span>
      </li>)}</ul>
    </details>
  </article>;
}

export function TrendSection({series, now, nowMs}: {series: readonly TrendSeries[]; now: number; nowMs: number}) {
  return <div className="grid gap-2">{series.map((s) => <TrendCard key={s.key} series={s} now={now} nowMs={nowMs}/>)}</div>;
}
