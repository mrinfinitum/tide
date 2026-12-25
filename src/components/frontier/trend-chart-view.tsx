"use client";
import {useState,type KeyboardEvent,type PointerEvent} from "react";
import type {TrendChart} from "@/lib/frontier/trend-chart";

function Plot({chart, active, setActive, className, compact = false}: {chart: TrendChart; active: number | null; setActive: (index: number | null) => void; className: string; compact?: boolean}) {
  const {plot, width, height} = chart;
  const sample = active === null ? null : chart.samples[active];
  const observed = sample ? chart.points.filter((point) => Math.floor(point.year) === sample.year) : [];
  const nearest = (event: PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * width;
    let best = 0;
    chart.samples.forEach((s, i) => { if (Math.abs(s.x - x) < Math.abs(chart.samples[best].x - x)) best = i; });
    setActive(best);
  };
  const tooltipLeft = sample ? (sample.x / width) * 100 : 0;

  return <div className={`relative ${className}`}>
    <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full overflow-visible" aria-hidden>
      {chart.yTicks.map((tick) => <g key={tick.label}>
        <line x1={plot.left} x2={plot.right} y1={tick.y} y2={tick.y} stroke="var(--line)" strokeWidth={1}/>
        <text x={plot.left - 8} y={tick.y + 3.5} textAnchor="end" className="mono fill-[var(--muted)] text-[10.5px]">{tick.label}</text>
      </g>)}
      {chart.xTicks.map((tick) => <text key={tick.label} x={tick.x} y={plot.bottom + 19} textAnchor="middle" className="mono fill-[var(--muted)] text-[10.5px]">{tick.label}</text>)}
      <line x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} stroke="var(--line)" strokeWidth={1}/>

      <line x1={chart.nowX} x2={chart.nowX} y1={plot.top} y2={plot.bottom} stroke="var(--line)" strokeWidth={1}/>
      <text x={chart.nowX + 4} y={plot.bottom - 6} className="mono fill-[var(--muted)] text-[10px]">now</text>

      {chart.thresholds.map((threshold) => <g key={threshold.label}>
        <line x1={plot.left} x2={plot.right} y1={threshold.y} y2={threshold.y} stroke="var(--muted)" strokeOpacity={.7} strokeWidth={1.5} strokeDasharray="6 4"/>
        <text x={plot.left + 6} y={threshold.y - 5} className="fill-[var(--muted)] text-[11px]">{compact ? threshold.label : `${threshold.label} · ${threshold.value}`}</text>
        {threshold.crossing !== null && threshold.crossingX !== null && (() => {
          const x = threshold.crossingX;
          return <g>
            <circle cx={x} cy={threshold.y} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2}/>
            <text x={x} y={threshold.y + 17} textAnchor="middle" className="mono fill-[var(--ink)] text-[10.5px]">{Math.floor(threshold.crossing)}</text>
          </g>;
        })()}
      </g>)}

      {chart.bandPath && <path d={chart.bandPath} fill="var(--chart-projected)" fillOpacity={.14}/>}
      <path d={chart.projectionPath} fill="none" stroke="var(--chart-projected)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      <path d={chart.fitPath} fill="none" stroke="var(--chart-measured)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      {chart.points.map((point) => point.excluded
        ? <circle key={`${point.label}-${point.year}`} cx={point.x} cy={point.y} r={3.5} fill="var(--surface)" stroke="var(--chart-measured)" strokeWidth={1.5}/>
        : <circle key={`${point.label}-${point.year}`} cx={point.x} cy={point.y} r={4} fill="var(--chart-measured)" stroke="var(--surface)" strokeWidth={2}/>)}
      {chart.exitsAt !== null && chart.exitX !== null && (() => {
        const x = chart.exitX;
        return <g>
          <path d={`M${x - 5},${plot.top + 7} L${x},${plot.top} L${x + 5},${plot.top + 7}`} fill="none" stroke="var(--chart-projected)" strokeWidth={2} strokeLinecap="round"/>
          <text x={x + 9} y={plot.top + 9} className="fill-[var(--ink)] text-[11px]">off the chart by {Math.floor(chart.exitsAt)}</text>
          {plot.right - x > 200 && <g>
            <text x={(x + plot.right) / 2 + 20} y={(plot.top + plot.bottom) / 2 - 8} textAnchor="middle" className="fill-[var(--muted)] text-[12px]">if it held to 2045</text>
            <text x={(x + plot.right) / 2 + 20} y={(plot.top + plot.bottom) / 2 + 14} textAnchor="middle" className="fill-[var(--ink)] text-[17px]">{chart.at2045}</text>
          </g>}
        </g>;
      })()}

      {sample && <line x1={sample.x} x2={sample.x} y1={plot.top} y2={plot.bottom} stroke="var(--ink)" strokeOpacity={.35} strokeWidth={1}/>}
      {sample?.y != null && <circle cx={sample.x} cy={sample.y} r={4} fill={sample.projected ? "var(--chart-projected)" : "var(--chart-measured)"} stroke="var(--surface)" strokeWidth={2}/>}
      <rect x={plot.left} y={plot.top} width={plot.right - plot.left} height={plot.bottom - plot.top} fill="transparent" onPointerMove={nearest} onPointerLeave={() => setActive(null)}/>
    </svg>
    {sample && <div className="pointer-events-none absolute top-0 z-10 w-max max-w-[14rem] rounded-lg bg-[var(--raised)] px-3 py-2 text-[12px] leading-5 shadow-[0_8px_24px_rgba(0,0,0,.35),inset_0_0_0_1px_var(--line)]"
      style={{left: `${tooltipLeft}%`, transform: tooltipLeft > 60 ? "translateX(calc(-100% - 10px))" : "translateX(10px)"}}>
      <p className="mono text-[11px] text-muted">{sample.year}</p>
      {observed.map((point) => <p key={point.label}><span className="font-medium">{point.value}</span> <span className="text-muted">{point.label} · {point.excluded ? "observed, not fitted" : "observed"}</span></p>)}
      {sample.value ? <p><span className="font-medium">{sample.value}</span> <span className="text-muted">{sample.projected ? "if the trend held" : "fitted trend"}</span></p> : <p className="text-muted">Off the chart</p>}
      {sample.band && <p className="text-muted">95% band {sample.band}</p>}
    </div>}
  </div>;
}

/** Which drawn width shows at which container width (one entry per TREND_CHART_WIDTHS: 360, 560, 760, 1000, 1280, 1640).
 * Each switch sits halfway between two drawn widths, so a chart is never scaled more than about 15% up or down. */
const VARIANTS = [
  "block @min-[460px]:hidden",
  "hidden @min-[460px]:block @min-[660px]:hidden",
  "hidden @min-[660px]:block @min-[880px]:hidden",
  "hidden @min-[880px]:block @min-[1140px]:hidden",
  "hidden @min-[1140px]:block @min-[1460px]:hidden",
  "hidden @min-[1460px]:block",
] as const;

/** Trend chart with a crosshair readout. The data is also in a table beside it, so the tooltip never gates a value.
 * `charts` comes from buildTrendCharts: the same chart drawn at each width, so labels keep their size on any screen. */
export function TrendChartView({charts, label}: {charts: TrendChart[]; label: string}) {
  const [active, setActive] = useState<number | null>(null);
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const last = charts[0].samples.length - 1;
    setActive((current) => current === null ? (event.key === "ArrowRight" ? 0 : last) : Math.min(last, Math.max(0, current + (event.key === "ArrowRight" ? 1 : -1))));
  };
  return <div role="img" aria-label={`${label} Use the left and right arrow keys to read values by year.`} tabIndex={0} onKeyDown={onKey} onBlur={() => setActive(null)} className="@container rounded-lg outline-offset-4 focus-visible:outline-2 focus-visible:outline-[var(--ink)]">
    {charts.map((chart, i) => <Plot key={chart.width} chart={chart} active={active} setActive={setActive} className={VARIANTS[i] ?? "hidden"} compact={chart.width < 500}/>)}
  </div>;
}
