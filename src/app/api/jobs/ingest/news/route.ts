import {NextResponse} from "next/server";
import {READS_CHANGED_BY,withReadRefresh} from "@/lib/data/refresh-reads";
import {fetchAllNewsSources} from "@/lib/data/providers/news-sources";
import {createIngestionRun,finishIngestionRun} from "@/lib/data/repositories/ingestion";
import {insertNewsItems} from "@/lib/data/repositories/news";
import {isAuthorizedJob} from "@/lib/jobs/auth";
import {NEWS_SOURCES} from "@/lib/threat/sources";

export const maxDuration=60;

async function ingest(request:Request){
  if(!isAuthorizedJob(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  const startedAt=new Date().toISOString();
  let runId:string;
  try{runId=await createIngestionRun({provider:"news",startedAt,requestedSeries:NEWS_SOURCES.length,metadata:{sources:NEWS_SOURCES.map((source)=>source.slug)}});}
  catch{return NextResponse.json({error:"Unable to log news ingestion"},{status:500});}

  const results=await fetchAllNewsSources(startedAt);
  const errors=results.filter((result)=>result.error).map((result)=>({source:result.source.slug,message:result.error}));
  let written=0;
  try{written=await insertNewsItems(results.flatMap((result)=>result.items));}
  catch(error){errors.push({source:"database",message:error instanceof Error?error.message:"Unknown error"});}
  const successful=results.filter((result)=>!result.error).length;
  const status=errors.length===0?"success":successful>0&&!errors.some((error)=>error.source==="database")?"partial":"failed";
  await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status,successfulSeries:successful,failedSeries:results.length-successful,observationsWritten:written,errors});
  return NextResponse.json({runId,status,sources:results.length,successful,newStories:written,errors},{status:status==="failed"?502:200});
}

export const GET=withReadRefresh(READS_CHANGED_BY.newsIngest,ingest);export const POST=withReadRefresh(READS_CHANGED_BY.newsIngest,ingest);
