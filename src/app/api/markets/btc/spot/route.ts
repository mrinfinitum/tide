import {NextResponse} from "next/server";
import {CoinbaseExchangeProvider} from "@/lib/data/providers/crypto";
import type {BtcSpotQuote} from "@/lib/types/markets";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(){
  try{
    const ticker=await new CoinbaseExchangeProvider().fetchBtcUsdTicker();
    const quote:BtcSpotQuote={symbol:"BTC-USD",price:ticker.price,bid:ticker.bid,ask:ticker.ask,volume24h:ticker.volume,marketTime:ticker.time,fetchedAt:ticker.fetchedAt,source:"Coinbase Exchange"};
    return NextResponse.json(quote,{headers:{"Cache-Control":"private, no-store, max-age=0","CDN-Cache-Control":"no-store"}});
  }catch{
    return NextResponse.json({error:"BTC spot quote is temporarily unavailable"},{status:502,headers:{"Cache-Control":"no-store"}});
  }
}
