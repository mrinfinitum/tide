import {describe,expect,it} from "vitest";
import {TOTAL_SUPPLY_SYMBOL,chainSymbol,priceSymbol,supplySymbol} from "@/lib/data/providers/stablecoins";
import type {SeriesPoint} from "@/lib/data/dashboard/series-metrics";
import {buildStablecoinView,isStaleDate,onOrBefore,pegPosition,recentHistory,shareOfLargest,signedPercent,usdCompact} from "./view";

const NOW=new Date("2026-12-26T12:00:00Z");
/** Daily points ending 2026-12-25, newest first; value(i) with i=0 the newest. */
const daily=(count:number,value:(i:number)=>number,newest="2026-12-25"):SeriesPoint[]=>Array.from({length:count},(_,i)=>({observationDate:new Date(Date.parse(`${newest}T00:00:00Z`)-i*86_400_000).toISOString().slice(0,10),value:value(i)}));

function histories(over:Record<string,SeriesPoint[]>={}){
  const map=new Map<string,SeriesPoint[]>([
    [TOTAL_SUPPLY_SYMBOL,daily(400,(i)=>250e9-i*0.1e9)],
    [supplySymbol("USDT"),daily(3,()=>170e9)],[supplySymbol("USDC"),daily(3,()=>75e9)],[supplySymbol("DAI"),daily(3,()=>5e9)],
    [priceSymbol("USDT"),daily(3,()=>0.9993)],[priceSymbol("USDC"),daily(3,()=>0.9998)],[priceSymbol("DAI"),daily(3,()=>1.0002)],
    [chainSymbol("USDT","ETHEREUM"),daily(2,()=>80e9)],[chainSymbol("USDT","TRON"),daily(2,()=>88e9)],[chainSymbol("USDT","AVALANCHE"),daily(2,()=>0.8e9)],[chainSymbol("USDT","OMNI"),daily(2,()=>0.9e9)],
    [chainSymbol("USDC","ETHEREUM"),daily(2,()=>50e9)],[chainSymbol("USDC","TRON"),daily(2,()=>0.03e9)],[chainSymbol("USDC","AVALANCHE"),daily(2,()=>0.2e9)],
    [chainSymbol("PYUSD","ETHEREUM"),daily(2,()=>1.5e9)],
  ]);
  for(const [k,v] of Object.entries(over))map.set(k,v);
  return map;
}

describe("stablecoin view",()=>{
  it("computes the total and its 7-day, 30-day and 1-year changes",()=>{
    const view=buildStablecoinView(histories(),NOW);
    expect(view.total).toEqual({value:250e9,date:"2026-12-25"});
    const [w,m,y]=view.changes;
    expect(w.absolute).toBeCloseTo(0.7e9,0);
    expect(m.percent).toBeCloseTo((250-247)/247*100,6);
    expect(y.absolute).toBeCloseTo(36.5e9,0);
    expect(view.history.at(-1)).toEqual({date:"2026-12-25",value:250e9});
    expect(view.history[0].date).toBe("2025-12-25");
    expect(view.stale).toBe(false);
  });
  it("leaves a change out when history does not reach back far enough",()=>{
    const view=buildStablecoinView(histories({[TOTAL_SUPPLY_SYMBOL]:daily(40,()=>1)}),NOW);
    expect(view.changes.find((c)=>c.days===365)!.percent).toBeNull();
    expect(view.changes.find((c)=>c.days===30)!.percent).toBe(0);
  });
  it("gives each coin's share of the covered total on the same day, largest first",()=>{
    const view=buildStablecoinView(histories(),NOW);
    expect(view.coins.map((c)=>c.key)).toEqual(["USDT","USDC","DAI"]);
    expect(view.coins[0].share).toBeCloseTo(68,6);
    expect(view.coins.reduce((s,c)=>s+(c.share??0),0)).toBeCloseTo(100,6);
  });
  it("sums chains and works out USDT and USDC on chains the source does not split",()=>{
    const view=buildStablecoinView(histories(),NOW);
    expect(view.chains.map((c)=>c.name)).toEqual(["Ethereum","Tron","Avalanche C-Chain","Omni (Bitcoin)"]);
    expect(view.chains[0].total).toBeCloseTo(131.5e9,0);
    // 245B − (169.7B + 50.23B) = 25.07B
    expect(view.otherChains!.value).toBeCloseTo(25.07e9,-6);
  });
  it("flags a coin outside a cent of $1, and only on a fresh price",()=>{
    expect(buildStablecoinView(histories(),NOW).peg.off).toEqual([]);
    const off=buildStablecoinView(histories({[priceSymbol("USDC")]:daily(2,()=>0.985)}),NOW);
    expect(off.peg.off.map((c)=>c.key)).toEqual(["USDC"]);
    const old=buildStablecoinView(histories({[priceSymbol("USDC")]:daily(2,()=>0.985,"2026-12-20")}),NOW);
    expect(old.peg.off).toEqual([]);
    expect(old.coins.find((c)=>c.key==="USDC")!.price!.stale).toBe(true);
    expect(old.peg.checked).toBe(2);
  });
  it("marks data stale 48 hours after the day it describes",()=>{
    expect(isStaleDate("2026-12-24",new Date("2026-12-26T23:00:00Z"))).toBe(false);
    expect(isStaleDate("2026-12-24",new Date("2026-12-27T01:00:00Z"))).toBe(true);
    expect(isStaleDate(null,NOW)).toBe(true);
    expect(buildStablecoinView(new Map(),NOW)).toMatchObject({total:null,stale:true,history:[]});
  });
  it("formats money and changes",()=>{
    expect(usdCompact(279.3e9)).toBe("$279B");
    expect(usdCompact(5.07e9)).toBe("$5.1B");
    expect(usdCompact(-2.4e9)).toBe("−$2.4B");
    expect(usdCompact(1.23e12)).toBe("$1.23T");
    expect(signedPercent(-1.234)).toBe("−1.2%");
    expect(signedPercent(null)).toBe("—");
    expect(onOrBefore(daily(5,(i)=>i),"2026-12-23")?.value).toBe(2);
  });
  it("cuts the history to the last 90 days",()=>{
    const view=buildStablecoinView(histories(),NOW);
    const recent=recentHistory(view.history,90);
    expect(recent[0].date).toBe("2026-09-26");
    expect(recent.at(-1)!.date).toBe("2026-12-25");
    expect(recentHistory([],90)).toEqual([]);
  });
});

describe("peg gauge and bars",()=>{
  it("places a price in the peg band",()=>{
    expect(pegPosition(1)).toBeCloseTo(0.5);
    expect(pegPosition(0.995)).toBeCloseTo(0.25);
    expect(pegPosition(1.01)).toBeCloseTo(1);
    expect(pegPosition(0.97)).toBe(0);
    expect(pegPosition(1.2)).toBe(1);
  });
  it("sizes bars against the largest value",()=>{
    expect(shareOfLargest([50,100,25])).toEqual([50,100,25]);
    expect(shareOfLargest([0,0])).toEqual([0,0]);
    expect(shareOfLargest([])).toEqual([]);
  });
});
