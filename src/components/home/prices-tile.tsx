"use client";

import {useEffect, useMemo, useState, type ReactNode} from "react";
import type {AssetPrices} from "@/lib/markets/asset-prices";
import {liveStale, type LiveQuote} from "@/lib/markets/live-quote";
import {PRICE_STALE_AFTER_DAYS} from "@/lib/markets/price-history";
import {DEFAULT_RANGE, RANGES, changePercent, withLivePrice, type RangeKey} from "@/lib/markets/price-ranges";

// A Prices tracker on the home board: chosen coins and stocks, each with its price, its change over the chosen
// range (1M to All) and a line. Ranges are computed on the server; live prices are polled while the tile is in a
// visible tab, and each row says where its price came from and when. Nothing is filled in for a missing price.

const POLL_MS = 15_000;
const closeStale = (date: string, now: Date) => (now.getTime() - Date.parse(`${date}T00:00:00Z`)) / 86_400_000 > PRICE_STALE_AFTER_DAYS + 1;
const usd = (v: number) => new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", maximumFractionDigits: v < 1 ? 6 : v < 10 ? 4 : 2, minimumFractionDigits: 2}).format(v);
const pct = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString("en-US", {maximumFractionDigits: Math.abs(v) < 10 ? 2 : Math.abs(v) < 1000 ? 1 : 0, minimumFractionDigits: Math.abs(v) < 10 ? 2 : Math.abs(v) < 1000 ? 1 : 0})}%`;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", {hour: "numeric", minute: "2-digit", timeZone: "UTC", timeZoneName: "short"});
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric", timeZone: "UTC"});

function Spark({points, label, big = false}: {points: readonly {price: number}[]; label: string; big?: boolean}) {
  if (points.length < 2) return <span aria-hidden/>;
  const prices = points.map((p) => p.price);
  const lo = Math.min(...prices), hi = Math.max(...prices), span = hi - lo || 1;
  const d = points.map((p, i) => `${i ? "L" : "M"}${((i / (points.length - 1)) * 100).toFixed(2)},${(30 - ((p.price - lo) / span) * 28).toFixed(2)}`).join(" ");
  return <svg viewBox="0 0 100 32" preserveAspectRatio="none" role="img" aria-label={label} className={`block w-full overflow-visible ${big ? "h-full" : "h-8"}`}>
    {big && <path d={`${d} L100,32 L0,32 Z`} fill="var(--hue, var(--ink))" opacity={0.07}/>}
    <path d={d} fill="none" stroke="var(--hue, var(--ink))" strokeWidth={big ? 2 : 1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"/>
  </svg>;
}

/** A tracker with this many assets or fewer shows each large: a big price and a chart that fills the card. Tiles have a
 *  fixed height on the board, so more than one asset goes back to compact rows. */
const LARGE_UP_TO = 1;

export function PricesTile({titleId, name, edit, prices, now}: {titleId: string; name: string; edit: ReactNode; prices: AssetPrices[] | null; now: string}) {
  const [range, setRange] = useState<RangeKey>(DEFAULT_RANGE);
  const [live, setLive] = useState<Record<string, LiveQuote>>(() => Object.fromEntries((prices ?? []).flatMap((a) => a.live ? [[a.key, a.live]] : [])));
  const [clock, setClock] = useState(() => new Date(now));
  const keys = useMemo(() => (prices ?? []).map((a) => a.key).join(","), [prices]);

  useEffect(() => {
    if (!keys) return;
    let stopped = false;
    const poll = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(`/api/markets/quotes?a=${encodeURIComponent(keys)}`, {cache: "no-store"});
        if (!response.ok || stopped) return;
        const body = await response.json() as {quotes?: LiveQuote[]};
        setLive((prev) => ({...prev, ...Object.fromEntries((body.quotes ?? []).map((q) => [q.key, q]))}));
        setClock(new Date());
      } catch { /* keep the last prices; their times show how old they are */ }
    };
    const timer = window.setInterval(poll, POLL_MS);
    const onShow = () => { if (document.visibilityState === "visible") void poll(); };
    document.addEventListener("visibilitychange", onShow);
    return () => { stopped = true; window.clearInterval(timer); document.removeEventListener("visibilitychange", onShow); };
  }, [keys]);

  const covered = new Set((prices ?? []).flatMap((a) => a.ranges.map((r) => r.key)));
  const sources = [...new Set((prices ?? []).flatMap((a) => [a.historySource, live[a.key]?.source].filter(Boolean)))];

  return <section aria-labelledby={titleId} className="card flex h-full flex-col overflow-hidden p-6">
    <div className="flex shrink-0 items-center gap-2.5 pr-20"><h2 id={titleId} className="shrink-0 truncate text-lg leading-6 tracking-[-.02em]">{name}</h2>{edit}</div>
    <div role="radiogroup" aria-label="Range" data-no-drag="" className="mt-3 flex shrink-0 flex-wrap gap-1">
      {RANGES.map((r) => <button key={r.key} type="button" role="radio" aria-checked={range === r.key} disabled={!covered.has(r.key)} onClick={() => setRange(r.key)}
        className={`mono cursor-pointer rounded-full px-2.5 py-1 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${range === r.key ? "bg-[var(--chip-active)] text-ink" : "text-muted hover:bg-[var(--chip)] hover:text-ink"}`}>{r.label}</button>)}
    </div>
    {prices === null ? <p className="mt-4 text-[13px] text-rust">Prices are unavailable right now. Nothing is estimated in their place.</p>
      : prices.length === 0 ? <p className="mt-4 text-[13px] text-muted">Nothing to show yet. Edit this tracker to add coins or stock tickers.</p>
      : <ul className={`mt-3 min-h-0 flex-1 overflow-hidden divide-y divide-[var(--line)] ${prices.length <= LARGE_UP_TO ? "flex flex-col" : "overflow-y-auto"}`}>{prices.map((asset) => {
        const quote = live[asset.key] ?? null;
        const view = asset.ranges.find((r) => r.key === range);
        const price = quote?.price ?? view?.latest.price ?? asset.ranges.at(-1)?.latest.price ?? null;
        const change = view && price !== null ? changePercent(view.base.price, price) : null;
        const line = view ? withLivePrice(view.line, quote) : [];
        // Stock quotes stop when the market closes, so only coins (which trade all day) and old daily closes are flagged.
        const stale = quote ? asset.kind === "coin" && liveStale(quote, clock) : asset.lastClose !== null && closeStale(asset.lastClose, clock);
        const rangeLabel = RANGES.find((r) => r.key === range)!.label;
        const spark = view ? <Spark big={prices.length <= LARGE_UP_TO} points={line} label={`${asset.name}, ${rangeLabel}: ${usd(view.base.price)} on ${day(view.base.date)} to ${price !== null ? usd(price) : "no price"}.`}/>
          : <span className="mono text-center text-[11px] text-muted">{asset.ranges.length ? "No data this far back" : ""}</span>;
        const sourceLine = <p className="mono truncate text-[11px] text-muted">
          {quote ? `${quote.source} · ${time(quote.asOf)}` : asset.lastClose ? `Close ${day(asset.lastClose)}` : asset.historyNote}
          {stale && <span className="ml-1.5 text-rust">· Stale</span>}
        </p>;
        const changeLine = change !== null ? <><span aria-hidden>{change > 0 ? "↑ " : change < 0 ? "↓ " : "→ "}</span>{pct(change)}</> : asset.historyNote && !quote ? "" : "—";
        // One asset: the price leads, big, and the chart takes the rest of the asset's share of the card.
        if (prices.length <= LARGE_UP_TO) return <li key={asset.key} className="flex min-h-0 flex-1 flex-col py-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[15px]">{asset.name} <span className="mono text-[11px] text-muted">{asset.symbol}</span></p>
              {sourceLine}
            </div>
            <p className="mono shrink-0 pt-0.5 text-[12px] text-muted">{changeLine}</p>
          </div>
          <p className="number mt-1 text-[clamp(1.75rem,3.6vw,2.5rem)] leading-none tracking-[-.02em]">{price !== null ? usd(price) : "—"}</p>
          <div className="mt-2 min-h-6 flex-1 overflow-hidden">{spark}</div>
          {view && <p className="mono mt-1.5 flex justify-between text-[10.5px] text-muted"><span>{day(view.base.date)}</span><span>{quote ? "Now" : day(view.latest.date)}</span></p>}
        </li>;
        return <li key={asset.key} className="grid grid-cols-[minmax(0,1fr)_minmax(3rem,6rem)_auto] items-center gap-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-[14px]">{asset.name} <span className="mono text-[11px] text-muted">{asset.symbol}</span></p>
            {sourceLine}
          </div>
          {spark}
          <div className="text-right">
            <p className="number text-[15px] leading-5">{price !== null ? usd(price) : "—"}</p>
            <p className="mono text-[11px] text-muted">{changeLine}</p>
          </div>
        </li>;
      })}</ul>}
    <p className="mono mt-3 shrink-0 text-[11px] leading-4 text-muted">
      {sources.length ? `${sources.join(", ")}. ` : ""}Updates every 15 s while open; times UTC. Not investment advice.
    </p>
  </section>;
}
