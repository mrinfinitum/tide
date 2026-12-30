import {timingSafeEqual} from "node:crypto";
import {NextResponse} from "next/server";
import {createIngestionRun,finishIngestionRun} from "@/lib/data/repositories/ingestion";
import {loadRecentHeadlines} from "@/lib/data/repositories/news";
import {countDraftsOn,insertDraft,recentStoryKeys} from "@/lib/data/repositories/spotlight-drafts";
import {checkDraft} from "@/lib/news/spotlight-draft";
import {loadNewsSpotlights,spotlightDraftsEnabled} from "@/lib/news/spotlight-store";
import {chooseStories,emptyUsage,researchStory,spotlightModel,writeDraft} from "@/lib/news/spotlight-writer";
import {storyClusters,uncoveredClusters} from "@/lib/news/story-picker";
import {SPOTLIGHTS} from "@/lib/news/spotlights";

export const runtime="nodejs";
export const maxDuration=300;

/** At most this many stories researched a day, which caps the day's model calls, searches and page fetches. */
const DAILY_STORIES=Math.min(3,Math.max(0,Number(process.env.SPOTLIGHT_DAILY_STORIES??3)||0));
const WINDOW_HOURS=48;
const CANDIDATES=15;
const RECENT_DAYS=7;
/** The research and writing are cut off this long after the run starts, inside the function's own 300-second limit. */
const RUN_DEADLINE_MS=280_000;

function authorized(request:Request){
  const expected=process.env.CRON_SECRET;
  const provided=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"");
  if(!expected||!provided||expected.length!==provided.length)return false;
  return timingSafeEqual(Buffer.from(expected),Buffer.from(provided));
}

// Daily, after the news is fetched, classified and scored: groups two days of stored headlines into stories, has
// Claude pick the few worth an "In focus" panel, research each with web search and page fetches, and draft it. The
// code then checks every claim (see checkDraft) and stores the draft for an editor. Nothing goes on the site until an
// editor approves it on the private review page. Off unless SPOTLIGHT_DRAFTS_ENABLED=1.
async function run(request:Request){
  if(!authorized(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  if(!spotlightDraftsEnabled())return NextResponse.json({status:"skipped",reason:"SPOTLIGHT_DRAFTS_ENABLED is not set"});
  if(!process.env.ANTHROPIC_API_KEY)return NextResponse.json({status:"skipped",reason:"ANTHROPIC_API_KEY is not set"});
  const now=new Date();
  const runDate=now.toISOString().slice(0,10);
  let runId:string;
  try{runId=await createIngestionRun({provider:"spotlight-drafts",startedAt:now.toISOString(),requestedSeries:DAILY_STORIES,metadata:{windowHours:WINDOW_HOURS,model:spotlightModel()}});}
  catch{return NextResponse.json({error:"Unable to log the run"},{status:500});}
  const usage=emptyUsage();
  const errors:{message:string}[]=[];
  try{
    const left=DAILY_STORIES-await countDraftsOn(runDate);
    if(left<=0){
      await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status:"success",successfulSeries:0,failedSeries:0,observationsWritten:0,errors:[]});
      return NextResponse.json({runId,status:"success",reason:"Today's stories are already drafted"});
    }
    const since=new Date(now.getTime()-WINDOW_HOURS*3_600_000).toISOString();
    const [rows,drafted,live]=await Promise.all([loadRecentHeadlines(since,now.toISOString(),3000),recentStoryKeys(RECENT_DAYS),loadNewsSpotlights()]);
    const shown=[...live,...SPOTLIGHTS.filter((s)=>!live.some((l)=>l.slug===s.slug))];
    const candidates=uncoveredClusters(storyClusters(rows),drafted,shown).slice(0,CANDIDATES);
    const picks=await chooseStories(candidates,shown.map((s)=>s.title),left,runDate,usage);
    const signal=AbortSignal.timeout(Math.max(30_000,RUN_DEADLINE_MS-(Date.now()-now.getTime())));
    const results=await Promise.all(picks.map(async({index,why})=>{
      const cluster=candidates[index];
      const storyUsage=emptyUsage();
      try{
        const research=await researchStory(cluster,runDate,storyUsage,signal);
        const output=await writeDraft(cluster,research,runDate,storyUsage,signal);
        const leads=cluster.headlines.slice(0,5);
        const first=cluster.headlines.map((h)=>h.publishedAt.slice(0,10)).toSorted()[0]??runDate;
        const check=output?checkDraft(output,{fetched:new Set(research.fetched.keys()),checkedAt:runDate,since:first,leads,terms:cluster.terms.slice(0,3)})
          :{ok:false as const,reason:"No draft came back (declined or unreadable).",notes:[]};
        const meta={why,usage:storyUsage,pagesOpened:research.fetched.size,researchStop:research.stopReason};
        const stored=check.ok
          ?await insertDraft({runDate,storyKey:cluster.key,slug:check.draft.slug,title:check.draft.title,draft:check.draft,status:"pending",reason:null,model:spotlightModel(),usage:meta})
          :await insertDraft({runDate,storyKey:cluster.key,slug:null,title:cluster.headlines[0].title,draft:null,status:"dropped",reason:[check.reason,...check.notes].join(" ").slice(0,400),model:spotlightModel(),usage:meta});
        return {story:cluster.headlines[0].title,drafted:check.ok,stored,reason:check.ok?null:check.reason};
      }catch(error){
        const message=error instanceof Error?error.message:"Unknown error";
        errors.push({message:`${cluster.headlines[0].title.slice(0,80)}: ${message}`});
        return {story:cluster.headlines[0].title,drafted:false,stored:false,reason:message};
      }finally{
        usage.input+=storyUsage.input;usage.output+=storyUsage.output;usage.searches+=storyUsage.searches;usage.fetches+=storyUsage.fetches;
      }
    }));
    const stored=results.filter((r)=>r.drafted&&r.stored).length;
    await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status:errors.length&&!stored?"failed":"success",successfulSeries:stored,failedSeries:results.length-stored,observationsWritten:results.filter((r)=>r.stored).length,errors});
    return NextResponse.json({runId,status:"success",headlines:rows.length,candidates:candidates.length,results,usage});
  }catch(error){
    const message=error instanceof Error?error.message:"Unknown error";
    await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status:"failed",successfulSeries:0,failedSeries:DAILY_STORIES,observationsWritten:0,errors:[...errors,{message}]}).catch(()=>{});
    return NextResponse.json({runId,status:"failed",error:message,usage},{status:502});
  }
}

export const GET=run;
export const POST=run;
