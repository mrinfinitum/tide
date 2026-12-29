import {NextResponse} from "next/server";
import {READS_CHANGED_BY,withReadRefresh} from "@/lib/data/refresh-reads";
import {findArticleImages} from "@/lib/data/providers/article-images";
import {createIngestionRun,finishIngestionRun} from "@/lib/data/repositories/ingestion";
import {listStoriesNeedingArticlePage,recordArticlePage} from "@/lib/data/repositories/news";
import {isAuthorizedJob} from "@/lib/jobs/auth";

export const maxDuration=60;

/** Stories from the last two weeks are looked at; older ones keep whatever picture and summary they have. Each page
 *  is read at most once, so the wider window costs only the pages not read yet. */
const WINDOW_DAYS=14;
const BATCH=150;

// Reads the publisher's article page for recent stories whose feed gave no picture or no usable summary, and stores
// the page's own preview image (og:image) and description (og:description) with the time it was read. Runs after
// the news ingest. Each page is read at most once.
async function enrich(request:Request){
  if(!isAuthorizedJob(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  const startedAt=new Date().toISOString();
  const since=new Date(Date.now()-WINDOW_DAYS*86_400_000).toISOString();
  let stories:{id:string;url:string}[];
  let runId:string;
  try{
    stories=await listStoriesNeedingArticlePage(since,BATCH);
    runId=await createIngestionRun({provider:"news-images",startedAt,requestedSeries:stories.length,metadata:{windowDays:WINDOW_DAYS}});
  }catch{return NextResponse.json({error:"Unable to start the news image run"},{status:500});}

  const found=await findArticleImages(stories.map((story)=>story.url),{concurrency:8,deadline:Date.now()+40_000});
  const errors:{source:string;message:string}[]=[];
  let checked=0,pictures=0,descriptions=0;
  for(const story of stories){
    const result=found.get(story.url);
    if(!result)continue; // Not reached before the deadline: tried again next run.
    try{
      if(await recordArticlePage(story.id,result.imageUrl,result.description,new Date().toISOString()))pictures++;
      if(result.description)descriptions++;
      checked++;
      if(result.reason&&!/^(no preview image|only the site's default|not a readable)/.test(result.reason))errors.push({source:new URL(story.url).hostname,message:result.reason});
    }catch(error){errors.push({source:"database",message:error instanceof Error?error.message:"Unknown error"});}
  }
  const status=errors.some((error)=>error.source==="database")?"failed":errors.length?"partial":"success";
  await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status,successfulSeries:checked,failedSeries:stories.length-checked,observationsWritten:pictures+descriptions,errors:errors.slice(0,50)});
  return NextResponse.json({runId,status,stories:stories.length,checked,pictures,descriptions,errors:errors.length},{status:status==="failed"?502:200});
}

export const GET=withReadRefresh(READS_CHANGED_BY.newsImages,enrich);export const POST=withReadRefresh(READS_CHANGED_BY.newsImages,enrich);
