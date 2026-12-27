import {NextResponse} from "next/server";
import {READS_CHANGED_BY,withReadRefresh} from "@/lib/data/refresh-reads";
import {z} from "zod";
import type {NormalizedObservation} from "@/lib/data/types";
import {isAuthorizedJob} from "@/lib/jobs/auth";
import {STABLECOIN_INDICATORS,STABLECOIN_SOURCE,fetchStablecoinObservations} from "@/lib/data/providers/stablecoins";
import {FEDERAL_REGISTER_SOURCE,fetchStablecoinRules} from "@/lib/data/providers/federal-register";
import {createIngestionRun,ensureIndicator,finishIngestionRun,writeSeriesObservations} from "@/lib/data/repositories/ingestion";
import {insertRegulatoryDocuments} from "@/lib/data/repositories/regulatory-documents";

export const runtime="nodejs";
export const maxDuration=60;

const requestSchema=z.object({startDate:z.string().date().optional()});
const daysAgo=(days:number)=>new Date(Date.now()-days*86_400_000).toISOString().slice(0,10);

// Daily: stablecoin supply and prices from the provider file (lib/data/providers/stablecoins.ts), and US stablecoin
// rules from the Federal Register. A GET (Vercel Cron) fetches the last ten days; a POST may pass startDate to
// backfill (default 2024-01-01). Re-running stores nothing new: unchanged values are skipped, changed ones become
// new revisions, and an unchanged rule is not stored twice.
async function ingest(request:Request){
  if(!isAuthorizedJob(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  const parsed=requestSchema.safeParse(request.method==="GET"?{}:await request.json().catch(()=>({})));
  if(!parsed.success)return NextResponse.json({error:"Invalid request",details:parsed.error.flatten()},{status:400});
  const startDate=parsed.data.startDate??(request.method==="GET"?daysAgo(10):"2024-01-01");
  let runId:string;
  try{runId=await createIngestionRun({provider:"stablecoins",startedAt:new Date().toISOString(),requestedSeries:STABLECOIN_INDICATORS.length+1,metadata:{startDate,source:STABLECOIN_SOURCE.slug,rules:FEDERAL_REGISTER_SOURCE.slug}});}
  catch{return NextResponse.json({error:"Unable to log stablecoin ingestion"},{status:500});}
  const errors:{symbol:string;message:string}[]=[];
  let successful=0,written=0;
  const message=(error:unknown)=>error instanceof Error?error.message:"Unknown error";

  try{
    const observations=await fetchStablecoinObservations(startDate);
    const bySymbol=new Map<string,NormalizedObservation[]>();
    for(const o of observations){const list=bySymbol.get(o.symbol)??[];list.push(o);bySymbol.set(o.symbol,list);}
    for(const indicator of STABLECOIN_INDICATORS){
      try{
        const id=await ensureIndicator({symbol:indicator.symbol,name:indicator.name,category:"stablecoins",subcategory:indicator.symbol.startsWith("STABLE_PRICE")?"price":indicator.symbol.startsWith("STABLE_CHAIN")?"chain":"supply",sourceSlug:STABLECOIN_SOURCE.slug,frequency:"daily",unit:indicator.unit,description:indicator.description,higherIsPositive:null});
        if(!id)throw new Error(`Data source ${STABLECOIN_SOURCE.slug} is not seeded`);
        written+=await writeSeriesObservations(id,bySymbol.get(indicator.symbol)??[]);
        successful+=1;
      }catch(error){errors.push({symbol:indicator.symbol,message:message(error)});}
    }
  }catch(error){errors.push({symbol:STABLECOIN_SOURCE.slug,message:message(error)});}

  try{
    const {documents,retrievedAt}=await fetchStablecoinRules();
    written+=await insertRegulatoryDocuments(FEDERAL_REGISTER_SOURCE.slug,documents,retrievedAt);
    successful+=1;
  }catch(error){errors.push({symbol:FEDERAL_REGISTER_SOURCE.slug,message:message(error)});}

  const status=errors.length===0?"success":successful>0?"partial":"failed";
  await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status,successfulSeries:successful,failedSeries:errors.length,observationsWritten:written,errors});
  return NextResponse.json({runId,status,successful,failed:errors.length,observationsWritten:written,errors},{status:status==="failed"?502:200});
}

export const GET=withReadRefresh(READS_CHANGED_BY.stablecoins,ingest);
export const POST=withReadRefresh(READS_CHANGED_BY.stablecoins,ingest);
