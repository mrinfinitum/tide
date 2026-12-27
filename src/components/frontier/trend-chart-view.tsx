"use client";
import {useEffect,useMemo,useRef,useState,type KeyboardEvent,type PointerEvent} from "react";
import {buildTrendChart,type TrendChart,type TrendSeries} from "@/lib/frontier/trend-chart";

function Plot({chart, active, setActive, className, compact = false, fill = false}: {chart: TrendChart; active: number | null; setActive: (index: number | null) => void; className: string; compact?: boolean; fill?: boolean}) {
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
  // Threshold labels sit just above their lines; where lines run close (a work week, month and year on a log
  // scale), each label above the lowest moves up until it clears the one below, so none print over another.
  const labelY: number[] = [];
  [...chart.thresholds.keys()].sort((a, b) => chart.thresholds[b].y - chart.thresholds[a].y).reduce((below, i) => {
    labelY[i] = Math.min(chart.thresholds[i].y - 5, below - 13);
    return labelY[i];
  }, Infinity);

  return <div className={`relative ${className}`}>
    <svg viewBox={`0 0 ${width} ${height}`} className={`block w-full overflow-visible ${fill ? "h-full" : "h-auto"}`} aria-hidden>
      {chart.yTicks.map((tick) => <g key={tick.label}>
        <line x1={plot.left} x2={plot.right} y1={tick.y} y2={tick.y} className="chart-grid"/>
        <text x={plot.left - 8} y={tick.y + 3.5} textAnchor="end" className="chart-tick">{tick.label}</text>
      </g>)}
      {chart.xTicks.map((tick) => <text key={tick.label} x={tick.x} y={plot.bottom + 19} textAnchor="middle" className="chart-tick">{tick.label}</text>)}
      <line x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} className="chart-baseline"/>

      <line x1={chart.nowX} x2={chart.nowX} y1={plot.top} y2={plot.bottom} stroke="var(--line)" strokeWidth={1}/>
      <text x={chart.nowX + 4} y={plot.bottom - 6} className="chart-tick">now</text>

      {/* Threshold lines here; their labels are drawn last, over every line and dot, so nothing runs through them. */}
      {chart.thresholds.map((threshold) => <line key={threshold.label} x1={plot.left} x2={plot.right} y1={threshold.y} y2={threshold.y} stroke="var(--muted)" strokeOpacity={.7} strokeWidth={1.5} strokeDasharray="6 4"/>)}
      {chart.thresholds.map((threshold) => <g key={threshold.label}>
        {threshold.crossing !== null && threshold.crossingX !== null && (() => {
          const x = threshold.crossingX;
          return <g>
            <circle cx={x} cy={threshold.y} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2}/>
            {/* Compact, the year is in the threshold's label instead: close crossings would print their years on top of each other. */}
            {!compact && <text x={x} y={threshold.y + 17} textAnchor="middle" stroke="var(--surface)" strokeWidth={3} strokeLinejoin="round" paintOrder="stroke" className="mono fill-[var(--ink)] text-[10.5px]">{Math.floor(threshold.crossing)}</text>}
          </g>;
        })()}
      </g>)}

      {chart.bandPath && <path d={chart.bandPath} fill="var(--chart-projected)" fillOpacity={.14}/>}
      <path d={chart.projectionPath} fill="none" stroke="var(--chart-projected)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      <path d={chart.fitPath} fill="none" stroke="var(--chart-measured)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      {chart.points.map((point) => point.excluded
        ? <circle key={`${point.label}-${point.year}`} cx={point.x} cy={point.y} r={3.5} fill="var(--surface)" stroke="var(--chart-measured)" strokeWidth={1.5}/>
        : <circle key={`${point.label}-${point.year}`} cx={point.x} cy={point.y} r={4} fill="var(--chart-measured)" stroke="var(--surface)" strokeWidth={2}/>)}
      {chart.endY !== null && <text x={plot.right} y={Math.max(plot.top + 11, chart.endY - 10)} textAnchor="end" className="fill-[var(--ink)] text-[11px]">{compact ? chart.at2045 : `${chart.at2045} in 2045, if it held`}</text>}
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

      {chart.thresholds.map((threshold, i) => <text key={threshold.label} x={plot.left + 6} y={labelY[i]} stroke="var(--surface)" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" className="fill-[var(--muted)] text-[11px]">{compact ? (threshold.crossing !== null ? `${threshold.label} · ${Math.floor(threshold.crossing)}` : threshold.label) : `${threshold.label} · ${threshold.value}`}</text>)}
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

function useReadout(sampleCount: number) {
  const [active, setActive] = useState<number | null>(null);
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const last = sampleCount - 1;
    setActive((current) => current === null ? (event.key === "ArrowRight" ? 0 : last) : Math.min(last, Math.max(0, current + (event.key === "ArrowRight" ? 1 : -1))));
  };
  return {active, setActive, onKey};
}

/** Below this height a fitted chart has too little room between its axes to read. */
const MIN_FILL_HEIGHT = 110;

const FOCUS = "rounded-lg outline-offset-4 focus-visible:outline-2 focus-visible:outline-[var(--ink)]";

/** Trend chart with a crosshair readout. The data is also in a table beside it, so the tooltip never gates a value.
 * `charts` comes from buildTrendCharts: the same chart drawn at each width, so labels keep their size on any screen. */
export function TrendChartView({charts, label}: {charts: TrendChart[]; label: string}) {
  const {active, setActive, onKey} = useReadout(charts[0].samples.length);
  return <div role="img" aria-label={`${label} Use the left and right arrow keys to read values by year.`} tabIndex={0} onKeyDown={onKey} onBlur={() => setActive(null)} className={`@container ${FOCUS}`}>
    {charts.map((chart, i) => <Plot key={chart.width} chart={chart} active={active} setActive={setActive} className={VARIANTS[i] ?? "hidden"} compact={chart.width < 500}/>)}
  </div>;
}

/**
 * A trend chart that fills its box, whatever its shape: once the box is measured, the chart is laid out
 * again by buildTrendChart at exactly that width and height, so text keeps its size and nothing is
 * stretched. Until then (and without JavaScript) the fixed-shape charts are shown.
 */
export function FittedTrendChart({series, now, charts, label}: {series: TrendSeries; now: number; charts: TrendChart[]; label: string}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{width: number; height: number; fill: boolean} | null>(null);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width), height = Math.round(entry.contentRect.height);
      // A box too short to hold a readable chart keeps the usual shape, cut off by the tile like before.
      const fill = height >= MIN_FILL_HEIGHT;
      setSize((current) => {
        const next = width < 200 ? null : {width, height: fill ? height : Math.round(width / 1.867), fill};
        return current && next && current.width === next.width && current.height === next.height && current.fill === next.fill ? current : next;
      });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const chart = useMemo(() => size ? buildTrendChart(series, {now, width: size.width, height: size.height}) : null, [series, now, size]);
  const {active, setActive, onKey} = useReadout((chart ?? charts[0]).samples.length);
  return <div ref={box} role="img" aria-label={`${label} Use the left and right arrow keys to read values by year.`} tabIndex={0} onKeyDown={onKey} onBlur={() => setActive(null)} className={`@container h-full w-full ${FOCUS}`}>
    {chart
      ? <Plot chart={chart} active={active} setActive={setActive} className={size?.fill ? "h-full" : ""} compact={chart.width < 500} fill={size?.fill}/>
      : charts.map((c, i) => <Plot key={c.width} chart={c} active={active} setActive={setActive} className={VARIANTS[i] ?? "hidden"} compact={c.width < 500}/>)}
  </div>;
}
