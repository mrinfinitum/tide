// The Economy page's pillar balance: how many of each pillar's indicators are improving, weakening or steady.
// It only counts the tone each indicator card already carries (set where the metric is built), so the panel
// and the cards below can never disagree. Stale indicators are counted on their own, never as steady.
import type {MetricDatum} from "@/lib/types/domain";

export interface PillarBalance{group:string;anchor:string;improving:number;weakening:number;steady:number;stale:number;total:number}

/** A stable in-page anchor for a pillar's section ("Money and liquidity" -> "pillar-money-and-liquidity"). */
export const pillarAnchor=(group:string)=>`pillar-${group.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}`;

export function pillarBalance(groups:readonly (readonly [string,readonly MetricDatum[]])[]):PillarBalance[]{
  return groups.filter(([,list])=>list.length>0).map(([group,list])=>{
    const stale=list.filter((m)=>m.freshness==="stale").length;
    const live=list.filter((m)=>m.freshness!=="stale");
    const improving=live.filter((m)=>m.tone==="positive").length;
    const weakening=live.filter((m)=>m.tone==="negative").length;
    return {group,anchor:pillarAnchor(group),improving,weakening,steady:live.length-improving-weakening,stale,total:list.length};
  });
}

/** Columns for a pillar's card grid, so no card sits alone on a row: 5 -> 3+2, 7 -> 4+3, 9 -> 3+3+3, 10 -> 4+4+2. */
export function gridColumns(count:number):3|4{
  if(count%4===0)return 4;
  if(count%3===0)return 3;
  return count%4===1?3:4;
}

/** The whole page's indicators by tone, for the Economy ring: each pillar's counts added up. */
export function economyBalance(pillars:readonly PillarBalance[]):{improving:number;weakening:number;steady:number;stale:number;total:number}{
  return pillars.reduce((sum,p)=>({improving:sum.improving+p.improving,weakening:sum.weakening+p.weakening,steady:sum.steady+p.steady,stale:sum.stale+p.stale,total:sum.total+p.total}),
    {improving:0,weakening:0,steady:0,stale:0,total:0});
}
