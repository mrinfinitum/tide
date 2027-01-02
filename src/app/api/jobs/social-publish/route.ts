import {NextResponse} from "next/server";
import {isAuthorizedJob} from "@/lib/jobs/auth";
import {runDue} from "@/lib/social/publish";

export const dynamic="force-dynamic";
export const maxDuration=300;

/** Hourly, 8 AM to 9 PM Central: sends the Instagram posts the owner scheduled in the review app (src/lib/social/publish.ts). */
export async function GET(request:Request){
  if(!isAuthorizedJob(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  try{
    const results=await runDue();
    for(const r of results)console.log(`[social-publish] ${r.id} ${r.ok?"posted":"not posted"}: ${r.message}`);
    return NextResponse.json({results});
  }catch(error){
    // 42P01: the table is not there yet, so nothing can be scheduled.
    if((error as {code?:string}).code==="42P01")return NextResponse.json({status:"off"});
    console.error("[social-publish] job failed",error instanceof Error?error.message:error);
    return NextResponse.json({error:"Publishing job failed"},{status:500});
  }
}
