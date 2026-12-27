import {NextResponse} from "next/server";
import {READS_CHANGED_BY,withReadRefresh} from "@/lib/data/refresh-reads";
import {findArticleImages} from "@/lib/data/providers/article-images";
import {createIngestionRun,finishIngestionRun} from "@/lib/data/repositories/ingestion";
import {listStoriesNeedingArticleImage,recordArticleImage} from "@/lib/data/repositories/news";
import {isAuthorizedJob} from "@/lib/jobs/auth";

export const maxDuration=60;

/** Stories from the last few days are looked at; older ones keep whatever picture they have. */
const WINDOW_DAYS=3;
const BATCH=60;

// Reads the publisher's article page for recent stories whose feed gave no picture, and stores the page's own
// preview image (og:image) with the time it was read. Runs after the news ingest. Each page is read at most once.
async function enrich(request:Request){
  if(!isAuthorizedJob(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  const startedAt=new Date().toISOString();
  const since=new Date(Date.now()-WINDOW_DAYS*86_400_000).toISOString();
  let stories:{id:string;url:string}[];
  let runId:string;
  try{
    stories=await listStoriesNeedingArticleImage(since,BATCH);
    runId=await createIngestionRun({provider:"news-images",startedAt,requestedSeries:stories.length,metadata:{windowDays:WINDOW_DAYS}});
  }catch{return NextResponse.json({error:"Unable to start the news image run"},{status:500});}

  const found=await findArticleImages(stories.map((story)=>story.url),{deadline:Date.now()+40_000});
  const errors:{source:string;message:string}[]=[];
  let checked=0,pictures=0;
  for(const story of stories){
    const result=found.get(story.url);
    if(!result)continue; // Not reached before the deadline: tried again next run.
    try{
      if(await recordArticleImage(story.id,result.imageUrl,new Date().toISOString()))pictures++;
      checked++;
      if(result.reason&&!/^(no preview image|only the site's default|not a readable)/.test(result.reason))errors.push({source:new URL(story.url).hostname,message:result.reason});
    }catch(error){errors.push({source:"database",message:error instanceof Error?error.message:"Unknown error"});}
  }
  const status=errors.some((error)=>error.source==="database")?"failed":errors.length?"partial":"success";
  await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status,successfulSeries:checked,failedSeries:stories.length-checked,observationsWritten:pictures,errors:errors.slice(0,50)});
  return NextResponse.json({runId,status,stories:stories.length,checked,pictures,errors:errors.length},{status:status==="failed"?502:200});
}

export const GET=withReadRefresh(READS_CHANGED_BY.newsImages,enrich);export const POST=withReadRefresh(READS_CHANGED_BY.newsImages,enrich);
