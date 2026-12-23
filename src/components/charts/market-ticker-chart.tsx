"use client";

import {useEffect,useState} from "react";
import {CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import type {TickerChartRange,TickerChartSeries} from "@/lib/types/markets";

const ranges:TickerChartRange[]=["1H","3H","1D","1W","1M","6M","1Y","5Y","ALL"];
const usd=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2});
const compactUsd=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:1});

function timestampLabel(timestamp:number,range:TickerChartRange){
  return range==="1H"||range==="3H"||range==="1D"
    ?new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"2-digit",timeZone:"America/New_York"}).format(new Date(timestamp))
    :new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:range==="1Y"||range==="5Y"||range==="ALL"?"2-digit":undefined,timeZone:"UTC"}).format(new Date(timestamp));
}

export function MarketTickerChart({tickers}:{tickers:readonly {symbol:string;name:string}[]}){
  const [symbol,setSymbol]=useState(tickers[0]?.symbol??"NVDA");
  const [range,setRange]=useState<TickerChartRange>("1D");
  const [series,setSeries]=useState<TickerChartSeries|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<string|null>(null);

  useEffect(()=>{
    let active=true;
    let initial=true;
    const controller=new AbortController();
    const load=async()=>{
      if(initial){setSeries(null);setLoading(true);}
      try{
        const response=await fetch(`/api/markets/nasdaq/chart?symbol=${encodeURIComponent(symbol)}&range=${range}`,{signal:controller.signal});
        if(!response.ok)throw new Error("Chart request failed");
        const next=await response.json() as TickerChartSeries;
        if(active){setSeries(next);setError(null);}
      }catch(requestError){
        if(active&&requestError instanceof Error&&requestError.name!=="AbortError")setError(initial?"Verified chart data is temporarily unavailable.":"Chart update delayed; showing the last verified series.");
      }finally{
        if(active&&initial)setLoading(false);
        initial=false;
      }
    };
    void load();
    const timer=setInterval(()=>void load(),5*60*1000);
    return()=>{active=false;controller.abort();clearInterval(timer);};
  },[range,symbol]);

  const positive=series?.direction==="up",negative=series?.direction==="down";
  const lineColor=positive?"var(--sea)":negative?"var(--rust)":"var(--muted)";
  const changeLabel=series?`${series.changePercent>0?"+":""}${series.changePercent.toFixed(2)}%`:"—";
  const arrow=positive?"↑":negative?"↓":"→";

  return <div className="border-y hairline bg-paper">
    <div className="flex flex-col gap-5 border-b hairline p-5 md:p-6">
      <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Select company">{tickers.map((ticker)=><button key={ticker.symbol} type="button" onClick={()=>setSymbol(ticker.symbol)} aria-pressed={symbol===ticker.symbol} className={`shrink-0 px-3 py-2 font-mono text-xs font-semibold uppercase tracking-[.08em] transition-colors ${symbol===ticker.symbol?"bg-inverse text-inverse-text":"bg-surface text-muted hover:text-ink"}`}>{ticker.symbol}</button>)}</div>
      <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="eyebrow">{series?.company??tickers.find((ticker)=>ticker.symbol===symbol)?.name??symbol} · {symbol}</p><div className="mt-2 flex flex-wrap items-baseline gap-4"><p className="number text-4xl leading-none md:text-5xl">{series?usd.format(series.currentPrice):"—"}</p><p className={`flex items-center gap-2 font-mono text-lg font-semibold ${positive?"positive":negative?"negative":"text-muted"}`}><span className="text-2xl">{arrow}</span>{changeLabel}</p></div></div><div className="flex flex-wrap gap-1" aria-label="Select chart timeframe">{ranges.map((item)=><button key={item} type="button" onClick={()=>setRange(item)} aria-pressed={range===item} className={`min-w-10 px-2.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[.08em] ${range===item?"bg-sea text-sea-contrast":"bg-surface text-muted hover:text-ink"}`}>{item}</button>)}</div></div>
    </div>
    <div className="relative h-[310px] px-2 py-5 sm:h-[370px] sm:px-4">
      {series&&<ResponsiveContainer width="100%" height="100%"><LineChart data={series.points} margin={{top:10,right:12,bottom:5,left:0}}><CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.7}/><XAxis type="number" dataKey="timestamp" domain={["dataMin","dataMax"]} tickFormatter={(value)=>timestampLabel(Number(value),range)} tick={{fill:"var(--muted)",fontSize:11,fontFamily:"var(--font-mono)"}} axisLine={false} tickLine={false} minTickGap={42}/><YAxis domain={["auto","auto"]} tickFormatter={(value)=>compactUsd.format(Number(value))} tick={{fill:"var(--muted)",fontSize:11,fontFamily:"var(--font-mono)"}} axisLine={false} tickLine={false} width={68}/><Tooltip labelFormatter={(value)=>timestampLabel(Number(value),range)} formatter={(value)=>[usd.format(Number(value)),"Price"]} contentStyle={{background:"var(--paper)",border:"1px solid var(--line)",borderRadius:0,fontFamily:"var(--font-mono)",fontSize:12}} cursor={{stroke:"var(--muted)",strokeDasharray:"3 3"}}/><Line type="monotone" dataKey="value" stroke={lineColor} strokeWidth={2.5} dot={false} activeDot={{r:4,fill:lineColor,stroke:"var(--paper)",strokeWidth:2}} isAnimationActive={false}/></LineChart></ResponsiveContainer>}
      {loading&&<div className="absolute inset-0 grid place-items-center bg-paper"><p className="eyebrow">Loading verified Nasdaq history…</p></div>}
      {!loading&&!series&&<div className="absolute inset-0 grid place-items-center px-6 text-center"><div><p className="font-medium">Chart unavailable</p><p className="mt-2 text-sm text-muted">TIDE will not draw a synthetic price series.</p></div></div>}
    </div>
    <div className="flex flex-col gap-2 border-t hairline px-5 py-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between"><p>{error??series?.coverageNote??"Waiting for verified observations."}</p><p className="font-mono uppercase tracking-[.08em]">{series?`Nasdaq · ${series.asOf} · refresh 5 min`:"Nasdaq source"}</p></div>
  </div>;
}
