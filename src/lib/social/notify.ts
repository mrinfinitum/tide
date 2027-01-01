import "server-only";
import {deliver} from "@/lib/account/email";
import {resendConfigured} from "@/lib/account/config";
import {BATCH_EMAILS_PER_DAY,reviewUrl} from "./config";
import {formatCentral} from "./rules";
import {batchEmailsSince,recordBatchEmail} from "./store";
import type {StoredVersion} from "./store";

// The "ready for review" email: plain text, a short list and one link. No images, no captions and no sign-in token:
// the link opens the review page, which asks the owner to sign in if needed.

export function reviewEmail(batchId:string,items:{label:string;version:StoredVersion}[]):{subject:string;text:string}{
  const count=items.length;
  const subject=count===1?`Ready for review: ${items[0].label}`:`${count} Frontier Drift posts ready for review`;
  const lines=items.map(({label,version})=>`- ${label} (v${version.number}), planned ${formatCentral(version.content.plannedAt)}`);
  const text=[
    count===1?"A post is ready for you to review:":"These posts are ready for you to review:","",...lines,"",
    reviewUrl(batchId),"",
    "Accept approves exactly the version shown. Reject sends your change request back to the social-media session, and the new version will come back here.",
  ].join("\n");
  return {subject,text};
}

export type EmailOutcome="sent"|"not-configured"|"daily-limit"|"failed";

export async function sendReviewEmail(batchId:string,items:{label:string;version:StoredVersion}[]):Promise<EmailOutcome>{
  const to=process.env.SOCIAL_REVIEW_EMAIL;
  const {subject,text}=reviewEmail(batchId,items);
  if(!to||!resendConfigured()){
    if(process.env.NODE_ENV==="development")console.info(`[social] review email (development only, not sent):\n${subject}\n${text}`);
    await recordBatchEmail(batchId,"Not sent: SOCIAL_REVIEW_EMAIL or Resend is not configured",false);
    return "not-configured";
  }
  if(await batchEmailsSince(24)>=BATCH_EMAILS_PER_DAY){
    await recordBatchEmail(batchId,`Not sent: ${BATCH_EMAILS_PER_DAY} review emails already sent in 24 hours`,false);
    return "daily-limit";
  }
  const result=await deliver(to,subject,text);
  await recordBatchEmail(batchId,result.ok?"Sent":`Failed: ${result.error}`,result.ok);
  return result.ok?"sent":"failed";
}
