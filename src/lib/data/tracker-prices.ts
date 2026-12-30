import "server-only";
import {loadLiveCoinQuote} from "@/lib/data/providers/coinbase-prices";
import {loadAllDailyPrices} from "@/lib/data/providers/coinmetrics-prices";
import {finnhubConfigured,loadLiveStockQuote,loadStockDailyPrices} from "@/lib/data/providers/finnhub";
import {parseAssetKey,type Asset} from "@/lib/markets/assets";
import {assetPrices,type AssetPrices} from "@/lib/markets/asset-prices";
import type {LiveQuote} from "@/lib/markets/live-quote";

// Prices for the Prices tracker tiles: daily history (Coin Metrics for coins, Finnhub candles for stocks) with the
// live price on top (Coinbase for coins, Finnhub for stocks). A source that fails leaves that part empty with a
// note; nothing is filled in.

export async function loadLiveQuote(asset:Asset):Promise<LiveQuote|null>{
  return asset.kind==="coin"?loadLiveCoinQuote(asset):loadLiveStockQuote(asset.code);
}

async function loadOne(asset:Asset,now:Date):Promise<AssetPrices>{
  if(asset.kind==="coin"){
    const [points,live]=await Promise.all([loadAllDailyPrices(asset.code),loadLiveQuote(asset)]);
    return assetPrices(asset,{points,source:"Coin Metrics",missing:"Daily history is unavailable right now."},live);
  }
  if(!finnhubConfigured())return assetPrices(asset,{points:null,source:"Finnhub",missing:"Stock prices are not connected yet."},null);
  const [points,live]=await Promise.all([loadStockDailyPrices(asset.code,now),loadLiveQuote(asset)]);
  return assetPrices(asset,{points,source:"Finnhub",missing:live?"Price history for stocks is not connected yet.":`No quote for ${asset.code}. Check the ticker.`},live);
}

/** Prices for the asset keys given, in order; unknown keys are skipped. */
export async function loadTrackerPrices(keys:readonly string[],now=new Date()):Promise<AssetPrices[]>{
  const assets=keys.map(parseAssetKey).filter((asset)=>asset!==null);
  return Promise.all(assets.map((asset)=>loadOne(asset,now)));
}
