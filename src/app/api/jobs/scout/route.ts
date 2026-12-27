import {timingSafeEqual} from "node:crypto";
import {NextResponse} from "next/server";
import {loadRecentHeadlines} from "@/lib/data/repositories/news";
import {createIngestionRun,finishIngestionRun} from "@/lib/data/repositories/ingestion";
import {insertScoutProposals,loadScoutDismissals} from "@/lib/data/repositories/scout";
import {feedKey,nameKey,scoutFeeds,scoutNames} from "@/lib/frontier/scout";
import {scoutSignals} from "@/lib/frontier/forecast-scout";
import {NEWS_SOURCES} from "@/lib/threat/sources";

export const runtime="nodejs";
export const maxDuration=60;
const WINDOW_DAYS=7;

function authorized(request:Request){
  const expected=process.env.CRON_SECRET;
  const provided=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"");
  if(!expected||!provided||expected.length!==provided.length)return false;
  return timingSafeEqual(Buffer.from(expected),Buffer.from(provided));
}

// Daily, after the news fetch: the industry scout reads the last week of stored headlines and stores today's
// proposals of names and feeds to add, and of stories that could become forecast signals. It changes nothing on the site; a person reviews and decides.
async function run(request:Request){
  if(!authorized(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  const now=new Date();
  const windowEnd=now.toISOString();
  const windowStart=new Date(now.getTime()-WINDOW_DAYS*86_400_000).toISOString();
  let runId:string;
  try{runId=await createIngestionRun({provider:"scout",startedAt:windowEnd,requestedSeries:3,metadata:{windowDays:WINDOW_DAYS}});}
  catch{return NextResponse.json({error:"Unable to log scout run"},{status:500});}
  try{
    const [rows,dismissed]=await Promise.all([loadRecentHeadlines(windowStart,windowEnd,8000),loadScoutDismissals()]);
    const stories=rows.map((row)=>({id:row.id,url:row.url,title:row.title,sourceName:row.sourceName,publishedAt:row.publishedAt}));
    const names=scoutNames(stories,undefined,dismissed.names);
    const feeds=scoutFeeds(stories,NEWS_SOURCES.map((source)=>source.name),undefined,dismissed.feeds);
    const signals=scoutSignals(stories,undefined,dismissed.signals);
    const written=await insertScoutProposals(windowEnd.slice(0,10),windowStart,windowEnd,[
      ...names.map((c)=>({kind:"name" as const,key:nameKey(c.name),label:c.name,details:c})),
      ...feeds.map((f)=>({kind:"feed" as const,key:feedKey(f.publisher),label:f.publisher,details:f})),
      ...signals.map((c)=>({kind:"signal" as const,key:c.key,label:c.title,details:c})),
    ]);
    await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status:"success",successfulSeries:3,failedSeries:0,observationsWritten:written,errors:[]});
    return NextResponse.json({runId,status:"success",stories:stories.length,names:names.map((c)=>c.name),feeds:feeds.map((f)=>f.publisher),signals:signals.length,written});
  }catch(error){
    const message=error instanceof Error?error.message:"Unknown error";
    await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status:"failed",successfulSeries:0,failedSeries:3,observationsWritten:0,errors:[{message}]}).catch(()=>{});
    return NextResponse.json({runId,status:"failed",error:message},{status:502});
  }
}

export const GET=run;
export const POST=run;
