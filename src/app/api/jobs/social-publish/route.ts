import {NextResponse} from "next/server";
import {isAuthorizedJob} from "@/lib/jobs/auth";
import {runDue} from "@/lib/social/publish";
import {xReady} from "@/lib/social/x-connection";
import {syncX} from "@/lib/social/x-live";

export const dynamic="force-dynamic";
export const maxDuration=300;

/**
 * Hourly, 8 AM to 9 PM Central: sends the Instagram and X posts the owner scheduled in the review app
 * (src/lib/social/publish.ts), then reads any new posts on X into the Live on X page.
 */
export async function GET(request:Request){
  if(!isAuthorizedJob(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  try{
    const results=await runDue();
    for(const r of results)console.log(`[social-publish] ${r.id} ${r.ok?"posted":"not posted"}: ${r.message}`);
    const live=await xReady()?await syncX().catch(()=>({ok:false as const,problem:"The posts on X could not be stored."})):null;
    if(live&&!live.ok)console.error("[social-publish] X could not be read:",live.problem);
    return NextResponse.json({results,x:live});
  }catch(error){
    // 42P01: the table is not there yet, so nothing can be scheduled.
    if((error as {code?:string}).code==="42P01")return NextResponse.json({status:"off"});
    console.error("[social-publish] job failed",error instanceof Error?error.message:error);
    return NextResponse.json({error:"Publishing job failed"},{status:500});
  }
}
