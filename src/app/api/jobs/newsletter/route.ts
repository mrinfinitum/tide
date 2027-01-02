import {NextResponse} from "next/server";
import {isAuthorizedJob} from "@/lib/jobs/auth";
import {newsletterEnabled} from "@/lib/newsletter/config";
import {isDraftDay,issueDate} from "@/lib/newsletter/issue";
import {makeDraft} from "@/lib/newsletter/issue-draft";
import {tablesMissing} from "@/lib/newsletter/issue-store";
import {notifyDraft,sendApprovedIssue} from "@/lib/newsletter/send";

export const maxDuration=60;

/** Every morning: sends the issue the owner approved, if any. On Fridays it then drafts the week's issue for the
 *  owner to review. While the newsletter is switched off it does neither. */
async function run(request:Request){
  if(!isAuthorizedJob(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  if(!newsletterEnabled())return NextResponse.json({status:"off"});
  const now=new Date();
  try{
    const sending=await sendApprovedIssue(now);
    const drafted=isDraftDay(now)?await makeDraft(now):false;
    if(drafted)await notifyDraft(issueDate(now));
    return NextResponse.json({sending,drafted},{status:sending.status==="refused"||sending.status==="stopped"?500:200});
  }catch(error){
    if(tablesMissing(error))return NextResponse.json({status:"tables-missing"},{status:503});
    console.error("[newsletter] job failed",error instanceof Error?error.message:error);
    return NextResponse.json({error:"Newsletter job failed"},{status:500});
  }
}

export const GET=run;export const POST=run;
