// The plain-English brief at the top of the Stablecoins page, read from the view. Describes; never forecasts.
import type {BeginnerBrief} from "@/lib/guidance/types";
import {STABLECOIN_COINS} from "@/lib/data/providers/stablecoins";
import {signedPercent,usdCompact,type StablecoinView} from "./view";

/** A 30-day move under this size (in percent) reads as flat. */
export const FLAT_BAND=1;

export function buildStablecoinBrief(view:StablecoinView):BeginnerBrief{
  const coins=STABLECOIN_COINS.map((coin)=>coin.key).join(", ");
  const meaning="Stablecoins are tokens meant to stay worth one dollar, backed by cash and short-term government debt. They matter here because they are how software agents and payment networks move money without a bank in the loop.";
  const month=view.changes.find((change)=>change.days===30);
  const watch=[
    view.peg.off.length?`${view.peg.off.map((coin)=>coin.key).join(" and ")} off its peg at the latest daily price`:"Any coin trading more than a cent away from $1",
    "The US GENIUS Act, which takes effect by 18 January 2027 at the latest",
  ];
  if(!view.total)return{topic:"Stablecoins",state:"NO DATA YET",tone:"neutral",summary:"No stablecoin supply has been stored yet, so no reading is shown.",meaning,watch};
  if(view.stale)return{topic:"Stablecoins",state:"DATA STALE",tone:"neutral",summary:`The newest supply figure is from ${view.total.date}, older than two days, so it is not read as current.`,meaning,watch};
  if(month?.percent==null||month.absolute===null)return{topic:"Stablecoins",state:"SUPPLY OBSERVED",tone:"neutral",summary:`${usdCompact(view.total.value)} across ${coins} on ${view.total.date}. Not enough history yet for a 30-day change.`,meaning,watch};
  const state=month.percent>FLAT_BAND?"SUPPLY GROWING":month.percent<-FLAT_BAND?"SUPPLY SHRINKING":"SUPPLY FLAT";
  const summary=`${state==="SUPPLY FLAT"?"Little changed":`${month.absolute>=0?"+":"−"}${usdCompact(Math.abs(month.absolute))}`} in 30 days (${signedPercent(month.percent)}), to ${usdCompact(view.total.value)} across ${coins} on ${view.total.date}.`;
  return{topic:"Stablecoins",state,tone:"neutral",summary,meaning,watch};
}
