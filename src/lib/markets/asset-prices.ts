// One coin or stock as the Prices tracker shows it: its ranges (1M to All) from the daily history with the live
// price on top, the live quote itself, and where each came from. Pure; the loader is src/lib/data/tracker-prices.ts.

import {assetKey,assetLabel,type Asset} from "./assets";
import type {LiveQuote} from "./live-quote";
import type {PricePoint} from "./price-history";
import {rangeViews,withLivePrice,type RangeView} from "./price-ranges";

export interface AssetPrices{
  key:string;
  kind:Asset["kind"];
  name:string;
  symbol:string;
  live:LiveQuote|null;
  ranges:RangeView[];
  /** Who supplied the daily history, or null when there is none. */
  historySource:string|null;
  /** Why there is no history, in words for the tile; null when there is history. */
  historyNote:string|null;
  /** The last daily close in the history, so a stale series can be flagged. */
  lastClose:string|null;
}

export function assetPrices(asset:Asset,history:{points:readonly PricePoint[]|null;source:string;missing:string},live:LiveQuote|null):AssetPrices{
  const {name,symbol}=assetLabel(asset);
  const points=history.points??[];
  const ranges=rangeViews(withLivePrice(points,live));
  return {
    key:assetKey(asset),kind:asset.kind,name,symbol,live,ranges,
    historySource:points.length?history.source:null,
    historyNote:points.length?null:history.missing,
    lastClose:points.at(-1)?.date??null,
  };
}
