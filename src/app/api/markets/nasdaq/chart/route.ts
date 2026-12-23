import {NextResponse} from "next/server";
import {z} from "zod";
import {loadNasdaqTickerChart} from "@/lib/data/providers/nasdaq";
import {NASDAQ_AI_SYMBOLS} from "@/lib/markets/ticker-chart";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const requestSchema=z.object({symbol:z.enum(NASDAQ_AI_SYMBOLS),range:z.enum(["1H","3H","1D","1W","1M","6M","1Y","5Y","ALL"])});

export async function GET(request:Request){
  const url=new URL(request.url);
  const parsed=requestSchema.safeParse({symbol:url.searchParams.get("symbol"),range:url.searchParams.get("range")});
  if(!parsed.success)return NextResponse.json({error:"Invalid Nasdaq chart request"},{status:400});
  try{
    const series=await loadNasdaqTickerChart(parsed.data.symbol,parsed.data.range);
    return NextResponse.json(series,{headers:{"Cache-Control":"public, s-maxage=300, stale-while-revalidate=60"}});
  }catch{
    return NextResponse.json({error:"Verified Nasdaq chart data is temporarily unavailable"},{status:502,headers:{"Cache-Control":"no-store"}});
  }
}
