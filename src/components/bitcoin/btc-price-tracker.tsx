"use client";

import {useEffect,useState} from "react";
import type {BtcSpotQuote} from "@/lib/types/markets";

const POLL_INTERVAL_MS=10_000;
const usd=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2});
const btcVolume=new Intl.NumberFormat("en-US",{maximumFractionDigits:0});

export function BtcPriceTracker({initialQuote,initialLive}:{initialQuote:BtcSpotQuote|null;initialLive:boolean}){
  const [quote,setQuote]=useState(initialQuote);
  const [status,setStatus]=useState<"connecting"|"live"|"delayed">(initialLive?"live":"connecting");

  useEffect(()=>{
    let active=true;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const poll=async()=>{
      if(!active)return;
      if(document.visibilityState==="hidden"){timer=setTimeout(poll,POLL_INTERVAL_MS);return;}
      try{
        const response=await fetch("/api/markets/btc/spot",{cache:"no-store"});
        if(!response.ok)throw new Error(`Quote request failed (${response.status})`);
        const next=await response.json() as BtcSpotQuote;
        if(active){setQuote(next);setStatus("live");}
      }catch{
        if(active)setStatus("delayed");
      }finally{
        if(active)timer=setTimeout(poll,POLL_INTERVAL_MS);
      }
    };
    timer=setTimeout(poll,initialLive?POLL_INTERVAL_MS:0);
    return()=>{active=false;if(timer)clearTimeout(timer);};
  },[initialLive]);

  const statusLabel=status==="live"?"Live · refreshes every 10 seconds":status==="delayed"?"Update delayed · showing last good quote":"Connecting to live quote";
  return <section className="border-b bg-surface hairline px-5 py-6 md:px-10 md:py-7" aria-live="polite">
    <div className="grid gap-6 md:grid-cols-[.8fr_1fr] md:items-center">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="eyebrow text-ink">BTC / USD spot</p>
          <span className={`h-2.5 w-2.5 rounded-full ${status==="live"?"animate-pulse bg-sea":status==="delayed"?"bg-rust":"bg-muted"}`} aria-hidden="true"/>
          <p className={`font-mono text-xs font-semibold uppercase tracking-[.12em] ${status==="delayed"?"text-rust":"text-muted"}`}>{statusLabel}</p>
        </div>
        <p className="number mt-4 text-[clamp(3rem,7vw,5.5rem)] leading-none">{quote?usd.format(quote.price):"—"}</p>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t hairline pt-5 sm:grid-cols-4 md:border-l md:border-t-0 md:pl-7 md:pt-0">
        <div><p className="eyebrow text-ink">Bid</p><p className="mt-2 font-mono text-base font-semibold">{quote?.bid!==null&&quote?.bid!==undefined?usd.format(quote.bid):"—"}</p></div>
        <div><p className="eyebrow text-ink">Ask</p><p className="mt-2 font-mono text-base font-semibold">{quote?.ask!==null&&quote?.ask!==undefined?usd.format(quote.ask):"—"}</p></div>
        <div><p className="eyebrow text-ink">24H volume</p><p className="mt-2 font-mono text-base font-semibold">{quote?.volume24h!==null&&quote?.volume24h!==undefined?`${btcVolume.format(quote.volume24h)} BTC`:"—"}</p></div>
        <div><p className="eyebrow text-ink">Last trade</p><p className="mt-2 font-mono text-sm font-semibold">{quote?`${new Date(quote.marketTime).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",second:"2-digit",timeZone:"UTC"})} UTC`:"—"}</p></div>
        <p className="col-span-2 font-mono text-[11px] uppercase tracking-wider text-muted sm:col-span-4">{quote?`${quote.source} · received ${new Date(quote.fetchedAt).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",second:"2-digit",timeZone:"UTC"})} UTC`:"Waiting for a verified Coinbase observation"}</p>
      </div>
    </div>
  </section>;
}
