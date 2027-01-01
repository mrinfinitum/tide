import type {CSSProperties} from "react";
import {FORECAST_START,MAINSTREAM_MARKER,TIMELINE_END,TIMELINE_ERAS,timelineLanes,trackPercent as track} from "@/lib/frontier/timeline";
import {decimalYear} from "@/lib/frontier/trends";
import {chapterHue,type Forecast} from "@/lib/frontier/forecasts";

export interface TimelineCrossing {
  year: number;
  label: string;
  detail: string;
  href: string;
  /** Computed from data past its check date. */
  stale?: boolean;
}

const TIMELINE_START = FORECAST_START;
const trackPercent = (year: number) => track(year, TIMELINE_START);
const YEARS = Array.from({length: TIMELINE_END - TIMELINE_START + 1}, (_, i) => TIMELINE_START + i);
/** One grid column per year; each forecast spans the five years up to its horizon, signals the years before 2030. */
const SPAN = TIMELINE_END - TIMELINE_START;
const col = (year: number) => year - TIMELINE_START + 1;
const COLUMN: Record<number, CSSProperties> = {2030: {gridColumn: `${col(2030)} / ${col(2035)}`}, 2035: {gridColumn: `${col(2035)} / ${col(2040)}`}, 2045: {gridColumn: `${col(2040)} / ${col(2045)}`}};
const LAUNCH = decimalYear(MAINSTREAM_MARKER.date.slice(0, 7));

function monthName(year: number) {
  const month = Math.min(11, Math.floor((year % 1) * 12));
  return `${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][month]} ${Math.floor(year)}`;
}

/** The 2022–2045 track: ChatGPT's launch, verified incidents since (teal ticks), sourced signals (teal), forecasts
 *  (amber) and where fitted trends cross a threshold (diamonds). */
export function HorizonTimeline({forecasts, now, crossings = [], incidents = []}: {forecasts: readonly Forecast[]; now: number; crossings?: readonly TimelineCrossing[]; incidents?: readonly {id: string; title: string; year: number}[]}) {
  const lanes = timelineLanes(forecasts).filter((lane) => lane.forecasts.length);
  const nowPct = trackPercent(now);
  return <figure className="card overflow-hidden" aria-label={`Timeline from ${TIMELINE_START} to ${TIMELINE_END}: signals, forecasts and trend crossings. The same data is in the table below.`}>
    <div className="overflow-x-auto">
      <div className="min-w-[880px] px-6 pt-6 pb-8 md:px-8">
        <div className="relative">
          {/* Year gridlines and the present */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {YEARS.filter((year) => year % 5 === 0).map((year) => <span key={year} className="absolute top-12 bottom-0 w-px bg-[var(--line)]" style={{left: `${trackPercent(year)}%`}}/>)}
            <span className="absolute top-8 bottom-0 w-px bg-[var(--verified)] shadow-[0_0_12px_var(--verified)]" style={{left: `${nowPct}%`}}/>
          </div>

          {/* Eras over a verified-to-scenario gradient */}
          <div className="relative h-8">
            {TIMELINE_ERAS.map((era) => <p key={era.label} className="eyebrow absolute top-0 truncate pr-2" style={{left: `${trackPercent(era.from)}%`, width: `${trackPercent(era.to) - trackPercent(era.from)}%`}}>
              {era.label}{era.to - era.from >= 4 && <> <span className="text-dim">{era.from}–{String(era.to - 1).slice(2)}</span></>}
            </p>)}
          </div>
          <div aria-hidden className="relative h-1.5 rounded-full" style={{background: `linear-gradient(90deg, var(--verified) 0%, var(--verified) ${nowPct}%, var(--scenario) ${Math.min(100, nowPct + 14)}%, color-mix(in srgb, var(--scenario) 35%, transparent) 100%)`}}>
            <span className="absolute -top-[3px] h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[var(--surface)] bg-[var(--verified)]" style={{left: `${nowPct}%`}}/>
          </div>
          <div className="relative mt-2 h-5">
            {YEARS.map((year) => <span key={year} aria-hidden={year % 5 !== 0 && year !== TIMELINE_START} className={`mono absolute -translate-x-1/2 text-[11px] ${year % 5 === 0 || year === TIMELINE_START ? "text-ink" : "text-transparent"} ${year === TIMELINE_START ? "!translate-x-0" : ""} ${year === TIMELINE_END ? "!-translate-x-full" : ""}`} style={{left: `${trackPercent(year)}%`}}>{year % 5 === 0 || year === TIMELINE_START ? year : "·"}</span>)}
            <span className="mono absolute top-5 -translate-x-1/2 whitespace-nowrap rounded bg-[var(--surface)] px-1 text-[11px] text-verified" style={{left: `${nowPct}%`}}>Now · {monthName(now)}</span>
          </div>

          {/* ChatGPT's launch, and every verified incident since, by month */}
          <div className="relative mt-9 h-20">
            <a href={MAINSTREAM_MARKER.source.url} target="_blank" rel="noreferrer" title={`${MAINSTREAM_MARKER.what} ${MAINSTREAM_MARKER.source.name}`} className="group absolute top-0 flex items-start gap-2" style={{left: `${trackPercent(LAUNCH)}%`}}>
              <span aria-hidden className="h-20 w-0.5 rounded bg-[var(--scenario)]"/>
              <span className="text-[12px] leading-tight"><span className="group-hover:underline">{MAINSTREAM_MARKER.label}</span><span className="mono mt-0.5 block text-[11px] text-muted">30 Nov 2022</span></span>
            </a>
            {incidents.length > 0 && <>
              <p className="eyebrow absolute top-10 whitespace-nowrap" style={{left: `calc(${trackPercent(LAUNCH)}% + 0.75rem)`}}>{incidents.length} verified incidents</p>
              <ul aria-label="Verified incidents since ChatGPT's launch" className="absolute inset-x-0 top-[3.75rem] h-4">
                {incidents.map((incident) => <li key={incident.id}><a href={`/records/${incident.id}`} title={`${incident.id} · ${incident.title}`} aria-label={`${incident.id}: ${incident.title}`}
                  className="absolute top-0 block h-4 w-1.5 -translate-x-1/2 rounded-full bg-[var(--verified)] opacity-80 transition-opacity hover:opacity-100" style={{left: `${trackPercent(incident.year)}%`}}/></li>)}
              </ul>
            </>}
          </div>

          {/* Where fitted trends cross a threshold */}
          {crossings.length > 0 && <div className="relative mt-8">
            <p className="eyebrow mb-3">Trend crossings · if the fitted trend held</p>
            <div className="relative h-[8.25rem]">
              {crossings.map((crossing, i) => {
                const pct = trackPercent(crossing.year);
                const right = pct > 62;
                return <a key={crossing.label} href={crossing.href} className={`group absolute flex max-w-[15rem] items-start gap-2 ${right ? "flex-row-reverse text-right" : ""}`} style={{left: `${pct}%`, top: `${(i % 3) * 2.75}rem`, transform: right ? "translateX(calc(-100% + 6px))" : "translateX(-6px)"}}>
                  <span aria-hidden className="mt-1 h-3 w-3 shrink-0 rotate-45 border-2 border-[var(--ink)] bg-[var(--surface)] transition-colors group-hover:bg-[var(--ink)]"/>
                  <span className="text-[13px] leading-tight"><span className="group-hover:underline">{crossing.label}</span><span className={`mono mt-0.5 block text-[11px] ${crossing.stale ? "text-rust" : "text-muted"}`}>{crossing.detail}</span></span>
                </a>;
              })}
            </div>
          </div>}

          {/* One lane per chapter */}
          {lanes.map((lane) => <section key={lane.key} aria-label={lane.title} className="relative mt-7 border-t hairline pt-4">
            <p className={`eyebrow mb-3 inline-flex items-center gap-2 ${chapterHue(lane.key as Forecast["theme"])}`}><span aria-hidden className="hue-dot h-2 w-2 rounded-full"/><span className="hue-text">{lane.number}</span> {lane.title}</p>
            <div className="grid grid-flow-row-dense gap-y-3" style={{gridTemplateColumns: `repeat(${SPAN}, minmax(0, 1fr))`}}>
              <ul className="flex flex-wrap content-start gap-x-3 gap-y-1.5 pr-4" style={{gridColumn: `1 / ${col(2030)}`}}>
                {lane.signals.map(({signal, short, year, beforeTrack}) => <li key={signal.key}>
                  <a href={`#signal-${signal.key}`} title={`${signal.title} · ${signal.publisher}, ${signal.published}`} className="group inline-flex items-center gap-1.5 text-[12px] leading-5">
                    <span aria-hidden className="h-2 w-2 rounded-full bg-[var(--verified)] shadow-[0_0_8px_color-mix(in_srgb,var(--verified)_60%,transparent)]"/>
                    <span className="group-hover:underline">{short}</span>
                    <span className="mono text-[11px] text-muted">{beforeTrack ? `${signal.published.slice(0, 4)} ←` : year === null ? signal.published : signal.published.slice(0, 4)}</span>
                  </a>
                </li>)}
              </ul>
              {lane.forecasts.map((forecast) => {
                const end = forecast.horizon === TIMELINE_END;
                return <a key={forecast.id} href={`#${forecast.id}`} style={COLUMN[forecast.horizon]} className={`group relative block rounded-lg py-1.5 transition-colors hover:bg-[var(--raised)] ${end ? "pr-5 pl-2 text-right" : "pl-5 pr-2"}`}>
                  <span aria-hidden className={`absolute top-[11px] h-2.5 w-2.5 rounded-full border-2 border-[var(--scenario)] bg-[var(--surface)] shadow-[0_0_10px_color-mix(in_srgb,var(--scenario)_55%,transparent)] transition-colors group-hover:bg-[var(--scenario)] ${end ? "-right-[5px]" : "-left-[5px]"}`}/>
                  <span className="mono block text-[11px] text-muted">{forecast.id}</span>
                  <span className="block text-[13px] leading-snug">{forecast.claim}</span>
                </a>;
              })}
            </div>
          </section>)}
        </div>

        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t hairline pt-4 text-[12px] text-muted">
          <span className="inline-flex items-center gap-2"><span aria-hidden className="h-2 w-2 rounded-full bg-[var(--verified)]"/>Signal · shipped, sourced</span>
          <span className="inline-flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-[var(--scenario)]"/>Forecast · prediction, placed at its horizon year</span>
          {crossings.length > 0 && <span className="inline-flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 rotate-45 border-2 border-[var(--ink)]"/>Trend crossing · extrapolated</span>}
          <span className="inline-flex items-center gap-2"><span aria-hidden className="h-3 w-1.5 rounded-full bg-[var(--verified)]"/>Verified incident · from Records</span>
          <span className="inline-flex items-center gap-2"><span aria-hidden className="h-3 w-px bg-[var(--verified)]"/>Today</span>
        </div>
      </div>
    </div>
  </figure>;
}
