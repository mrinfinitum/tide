import {NextResponse} from "next/server";
import {loadLiveQuote} from "@/lib/data/tracker-prices";
import {MAX_ASSETS,cleanAssets,parseAssetKey} from "@/lib/markets/assets";

export const runtime="nodejs";
export const dynamic="force-dynamic";

/**
 * GET ?a=coin:btc,stock:AAPL -> {quotes:[LiveQuote…], missing:[keys]}. The live prices the Prices tracker tiles
 * poll for. Each quote carries its source and the provider's own time; a key with no price is listed in missing
 * rather than given a value. Upstream answers are cached per symbol in the providers, so polling stays cheap.
 */
export async function GET(request:Request){
  const raw=new URL(request.url).searchParams.get("a")??"";
  const keys=cleanAssets(raw.split(",").slice(0,MAX_ASSETS*2));
  if(!keys.length)return NextResponse.json({error:"No known coins or tickers given."},{status:400,headers:{"Cache-Control":"no-store"}});
  const quotes=await Promise.all(keys.map((key)=>loadLiveQuote(parseAssetKey(key)!)));
  return NextResponse.json({quotes:quotes.filter((quote)=>quote!==null),missing:keys.filter((_,i)=>!quotes[i])},
    {headers:{"Cache-Control":"private, no-store, max-age=0","CDN-Cache-Control":"no-store"}});
}
