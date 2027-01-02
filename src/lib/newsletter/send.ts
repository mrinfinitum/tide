import "server-only";
import {deliver} from "@/lib/account/email";
import {emailKey,resendConfigured} from "@/lib/account/config";
import {emailHash,normalizeEmail,sha256Hex} from "@/lib/account/tokens";
import {absoluteUrl} from "@/lib/frontier/site";
import {issueDailyCap,newsletterKey,postalAddress,sendingBlockers} from "./config";
import {openEmail,unsubscribeToken} from "./crypto";
import {issueDate,issueHash,parseIssueContent} from "./issue";
import {issueHtml,issueText} from "./issue-render";
import {claimRecipient,closeIssueIfDone,deliveriesToday,finishDelivery,nextApproved,releaseClaim,type StoredIssue} from "./issue-store";

// Sends an approved issue, one message per subscriber. Nothing leaves unless the newsletter is switched on, a mailing
// address is set and the issue is exactly the one the owner approved. Each subscriber is claimed in the database
// before their email goes out, so the worst an interruption can do is miss someone, never email them twice.

/** Stop starting new messages after this long, so the job ends inside its 60-second limit. */
const SEND_BUDGET_MS=40_000;
/** Resend allows 10 requests a second for the whole account; this stays at about 5. */
const PAUSE_MS=200;

export interface SendResult{status:"blocked"|"nothing-approved"|"refused"|"sending"|"sent"|"stopped";sent:number;failed:number;unknown:number;detail?:string|string[]}

export async function sendApprovedIssue(now=new Date(),pauseMs=PAUSE_MS):Promise<SendResult>{
  const counts={sent:0,failed:0,unknown:0};
  const blockers=sendingBlockers();
  const key=newsletterKey(),address=postalAddress();
  if(blockers.length||!key||!address)return {status:"blocked",...counts,detail:blockers};
  const issue=await nextApproved(issueDate(now));
  if(!issue)return {status:"nothing-approved",...counts};
  const content=parseIssueContent(issue.content);
  if(!content||issueHash(issue)!==issue.approvedHash)return {status:"refused",...counts,detail:"The stored issue is not the one that was approved."};
  const started=Date.now();
  let left=issueDailyCap()-await deliveriesToday();
  while(left>0&&Date.now()-started<SEND_BUDGET_MS){
    const recipient=await claimRecipient(issue.id);
    if(!recipient)break;
    left--;
    const to=openEmail(recipient.emailSealed,key);
    if(!to){counts.failed++;await finishDelivery(issue.id,recipient.id,"failed","The stored address could not be opened");continue;}
    const token=encodeURIComponent(unsubscribeToken(recipient.id,key));
    const input={subject:issue.subject,intro:issue.intro,content,postalAddress:address,unsubscribeUrl:absoluteUrl(`/newsletter/unsubscribe?t=${token}`)};
    const result=await deliver(to,issue.subject,issueText(input),{html:issueHtml(input),idempotencyKey:`brief/${issue.id}/${recipient.id}`,
      // One-click unsubscribe for Gmail, Yahoo and others (RFC 8058).
      headers:{"List-Unsubscribe":`<${absoluteUrl(`/api/newsletter/unsubscribe?t=${token}`)}>`,"List-Unsubscribe-Post":"List-Unsubscribe=One-Click"}});
    if(result.ok){counts.sent++;await finishDelivery(issue.id,recipient.id,"sent",null);}
    else if(result.status===undefined){counts.unknown++;await finishDelivery(issue.id,recipient.id,"unknown",result.error);}
    else if(result.status===400||result.status===422){counts.failed++;await finishDelivery(issue.id,recipient.id,"failed",result.error);}
    else{
      // A limit, a bad key or an outage at Resend: it affects everyone, so give this claim back and stop for today.
      await releaseClaim(issue.id,recipient.id);
      return {status:"stopped",...counts,detail:result.error};
    }
    if(pauseMs)await new Promise((resolve)=>setTimeout(resolve,pauseMs));
  }
  return {status:await closeIssueIfDone(issue.id)?"sent":"sending",...counts};
}

/** The editor addresses in ADMIN_EMAILS. Read from the environment only when an email is about to be sent to them. */
const editorAddresses=()=>(process.env.ADMIN_EMAILS??"").split(",").map(normalizeEmail).filter((email):email is string=>email!==null);

/** Emails the issue to the signed-in editor alone. Works with the newsletter switched off. */
export async function sendTest(issue:StoredIssue,accountEmailHash:string|null):Promise<{ok:boolean;message:string}>{
  const content=parseIssueContent(issue.content),key=emailKey();
  if(!content)return {ok:false,message:"This issue can't be read."};
  if(!resendConfigured()||!key)return {ok:false,message:"Email sending is not set up here (RESEND_API_KEY and EMAIL_FROM)."};
  const to=editorAddresses().find((email)=>emailHash(email,key)===accountEmailHash);
  if(!to)return {ok:false,message:"Your editor address could not be found."};
  const input={subject:issue.subject,intro:issue.intro,content,postalAddress:postalAddress()??"[Mailing address not set yet]",unsubscribeUrl:absoluteUrl("/newsletter/unsubscribe")};
  const result=await deliver(to,`[Test] ${issue.subject}`,issueText(input),{html:issueHtml(input)});
  return result.ok?{ok:true,message:"Test sent to your own address. Its unsubscribe link does nothing."}:{ok:false,message:`The test was not sent: ${result.error}.`};
}

/** Tells the editors a draft is waiting. */
export async function notifyDraft(weekEnd:string):Promise<void>{
  for(const to of editorAddresses())await deliver(to,`Draft ready: The Frontier Brief, ${weekEnd}`,
    ["This week's issue is drafted and waiting for you.","",absoluteUrl("/account/newsletter"),"","Nothing is sent to subscribers until you approve it."].join("\n"),{idempotencyKey:`brief-draft/${weekEnd}/${sha256Hex(to).slice(0,16)}`});
}
