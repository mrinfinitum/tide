import {timingSafeEqual} from "node:crypto";
import {READS_CHANGED_BY,withReadRefresh} from "@/lib/data/refresh-reads";
import {NextResponse} from "next/server";
import {CAPEX_COMPANIES,capexSymbol,fetchCapexFacts,quarterlyCapex} from "@/lib/data/providers/sec-capex";
import {createIngestionRun,findIndicatorId,finishIngestionRun,getObservationVersions,insertIndicatorObservations} from "@/lib/data/repositories/ingestion";

export const runtime="nodejs";
export const maxDuration=60;

function authorized(request:Request){
  const expected=process.env.CRON_SECRET;
  const provided=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"");
  if(!expected||!provided||expected.length!==provided.length)return false;
  return timingSafeEqual(Buffer.from(expected),Buffer.from(provided));
}

// Daily: quarterly capital spending of the largest AI builders from their SEC filings. A quarter is stored with
// the filing date as its release and availability date; a changed value is stored as a new revision, never over
// the old one. SEC asks automated clients to stay under ten requests a second; this makes five.
async function ingest(request:Request){
  if(!authorized(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  let runId:string;
  try{runId=await createIngestionRun({provider:"sec-edgar",startedAt:new Date().toISOString(),requestedSeries:CAPEX_COMPANIES.length,metadata:{concept:"capital spending"}});}
  catch{return NextResponse.json({error:"Unable to log ingestion run"},{status:500});}
  const errors:{symbol:string;message:string}[]=[];
  let successful=0,written=0;
  for(const company of CAPEX_COMPANIES){
    const symbol=capexSymbol(company.ticker);
    try{
      const indicatorId=await findIndicatorId(symbol);
      if(!indicatorId)throw new Error("Indicator is not seeded in the database");
      const quarters=quarterlyCapex(await fetchCapexFacts(company)).filter((q)=>q.end>="2022-01-01");
      if(quarters.length){
        const existing=await getObservationVersions(indicatorId,quarters[0].end,quarters.at(-1)!.end);
        const rows=quarters.flatMap((q)=>{
          const versions=existing.filter((row)=>row.observation_date===q.end);
          if(versions.some((row)=>Number(row.value)===q.value))return [];
          const revisionNumber=versions.length?Math.max(...versions.map((row)=>row.revision_number))+1:0;
          return [{indicatorId,observationDate:q.end,releaseDate:q.filed,availableAt:`${q.filed}T23:59:59Z`,value:q.value,revisionNumber,sourceTimestamp:`${q.filed}T00:00:00Z`}];
        });
        written+=await insertIndicatorObservations(rows);
      }
      successful+=1;
    }catch(error){errors.push({symbol,message:error instanceof Error?error.message:"Unknown error"});}
  }
  const status=errors.length===0?"success":successful>0?"partial":"failed";
  await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status,successfulSeries:successful,failedSeries:errors.length,observationsWritten:written,errors});
  return NextResponse.json({runId,status,requested:CAPEX_COMPANIES.length,successful,failed:errors.length,observationsWritten:written,errors},{status:status==="failed"?502:200});
}

export const POST=withReadRefresh(READS_CHANGED_BY.indicators,ingest);
export const GET=withReadRefresh(READS_CHANGED_BY.indicators,ingest);
