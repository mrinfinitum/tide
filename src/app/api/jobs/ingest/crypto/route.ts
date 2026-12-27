import {timingSafeEqual} from "node:crypto";
import {READS_CHANGED_BY,withReadRefresh} from "@/lib/data/refresh-reads";
import {NextResponse} from "next/server";
import {z} from "zod";
import type {NormalizedObservation} from "@/lib/data/types";
import {CoinMetricsCommunityProvider,CoinbaseExchangeProvider} from "@/lib/data/providers/crypto";
import {createIngestionRun,findAssetAndSource,findIndicatorId,finishIngestionRun,getObservationVersions,insertAssetPrice,insertIndicatorObservations} from "@/lib/data/repositories/ingestion";

export const runtime="nodejs";export const maxDuration=60;
const requestSchema=z.object({startDate:z.string().date().optional()});
function authorized(request:Request){const expected=process.env.CRON_SECRET;const provided=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"");if(!expected||!provided||expected.length!==provided.length)return false;return timingSafeEqual(Buffer.from(expected),Buffer.from(provided));}
function defaultStartDate(days:number){const date=new Date();date.setUTCDate(date.getUTCDate()-days);return date.toISOString().slice(0,10);}

async function ingest(request:Request){
  if(!authorized(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  const parsed=requestSchema.safeParse(request.method==="GET"?{}:await request.json().catch(()=>({})));if(!parsed.success)return NextResponse.json({error:"Invalid request",details:parsed.error.flatten()},{status:400});
  const startDate=parsed.data.startDate??(request.method==="GET"?defaultStartDate(7):"2024-01-01");const startedAt=new Date().toISOString();
  let runId:string;try{runId=await createIngestionRun({provider:"crypto",startedAt,requestedSeries:7,metadata:{startDate}});}catch{return NextResponse.json({error:"Unable to log crypto ingestion"},{status:500});}
  const errors:{symbol:string;message:string}[]=[];let successful=0,written=0;
  async function writeSeries(symbol:string,observations:NormalizedObservation[]){
    const indicatorId=await findIndicatorId(symbol);if(!indicatorId)throw new Error(`${symbol} is not seeded`);if(!observations.length)return 0;
    const firstDate=observations[0].observationDate,lastDate=observations.at(-1)!.observationDate;const existing=await getObservationVersions(indicatorId,firstDate,lastDate);
    const byDate=new Map<string,{value:number;revision_number:number}[]>();for(const row of existing){const versions=byDate.get(row.observation_date)??[];versions.push({value:Number(row.value),revision_number:row.revision_number});byDate.set(row.observation_date,versions);}
    const rows=observations.flatMap((o)=>{const versions=byDate.get(o.observationDate)??[];if(versions.some((item)=>item.value===o.value))return[];const revisionNumber=versions.length?Math.max(...versions.map((item)=>item.revision_number))+1:0;return[{indicatorId,observationDate:o.observationDate,releaseDate:o.releaseDate,availableAt:o.availableAt,value:o.value,revisionNumber,sourceTimestamp:o.sourceTimestamp}];});return insertIndicatorObservations(rows);
  }
  try{const provider=new CoinMetricsCommunityProvider();const observations=[...await provider.fetchBitcoinMetrics(startDate),...await provider.fetchCoreStablecoinMarketCap(startDate)];const grouped=new Map<string,NormalizedObservation[]>();for(const observation of observations){const rows=grouped.get(observation.symbol)??[];rows.push(observation);grouped.set(observation.symbol,rows);}for(const [symbol,rows] of grouped){try{written+=await writeSeries(symbol,rows);successful+=1;}catch(error){errors.push({symbol,message:error instanceof Error?error.message:"Unknown error"});}}}catch(error){errors.push({symbol:"coinmetrics",message:error instanceof Error?error.message:"Unknown error"});}
  try{const ticker=await new CoinbaseExchangeProvider().fetchBtcUsdTicker();const identifiers=await findAssetAndSource("BTC","coinbase-exchange");if(!identifiers)throw new Error("Coinbase asset or source is not seeded");await insertAssetPrice({assetId:identifiers.assetId,priceDate:ticker.time,availableAt:ticker.fetchedAt,close:ticker.price,volume:ticker.volume,sourceId:identifiers.sourceId});written+=1;successful+=1;}catch(error){errors.push({symbol:"BTC-USD",message:error instanceof Error?error.message:"Unknown error"});}
  const failed=errors.length,status=failed===0?"success":successful>0?"partial":"failed";await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status,successfulSeries:successful,failedSeries:failed,observationsWritten:written,errors});return NextResponse.json({runId,status,successful,failed,observationsWritten:written,errors},{status:status==="failed"?502:200});
}
export const GET=withReadRefresh(READS_CHANGED_BY.indicators,ingest);export const POST=withReadRefresh(READS_CHANGED_BY.indicators,ingest);
