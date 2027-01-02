"use server";
import {refresh} from "next/cache";
import {currentAdmin} from "@/lib/account/admin";
import {UUID,SHA256} from "@/lib/social/api";
import {metaToken} from "@/lib/social/config";
import {instagramProblem} from "@/lib/social/meta-publish";
import {runWindow,scheduleProblem} from "@/lib/social/publish-times";
import {filesForX,runAttempt,settleStuck,type PublishResult} from "@/lib/social/publish";
import {approvalOf,cancelScheduled,latestPublishAttempt,reservePublish,versionsById,type AppPlatform,type StoredVersion} from "@/lib/social/store";
import {xReady} from "@/lib/social/x-connection";
import {xProblem} from "@/lib/social/x-publish";

// The owner's publishing buttons for an accepted post on Instagram or X: schedule it for its planned time, cancel that,
// or post it now. Each checks the owner is signed in, since server actions can be called directly. Scheduling and posting
// also need this exact version to be accepted and the owner's word that it isn't booked there by hand.

export type PublishState=PublishResult;
const no=(message:string):PublishState=>({ok:false,message});
const OUT_OF_DATE="This form is out of date. Reload the page.";
const platformOf=(form:FormData):AppPlatform|null=>{const p=form.get("platform");return p==="instagram"||p==="x"?p:null;};

async function ready(form:FormData):Promise<{ok:true;version:StoredVersion;platform:AppPlatform;accountId:string}|{ok:false;state:PublishState}>{
  const stop=(message:string)=>({ok:false as const,state:no(message)});
  const admin=await currentAdmin().catch(()=>null);
  if(!admin)return stop("Sign in as the reviewer first.");
  const versionId=form.get("versionId"),shownHash=form.get("contentHash"),platform=platformOf(form);
  if(typeof versionId!=="string"||!UUID.test(versionId)||typeof shownHash!=="string"||!SHA256.test(shownHash)||!platform)return stop(OUT_OF_DATE);
  const x=platform==="x";
  if(form.get("notBooked")!=="yes")return stop(x?"Confirm first that it isn't booked on X.":"Confirm first that it isn't booked in Business Suite.");
  if(x?!(await xReady()):!metaToken())return stop(x?"X is not connected. Connect it on the Live on X page.":"Meta is not connected on this deployment.");
  const [version]=await versionsById([versionId]);
  if(!version||version.contentHash!==shownHash)return stop("This version changed after the page was opened. Reload the page.");
  const {approved,bundle}=await approvalOf(version);
  if(!approved||!bundle)return stop("This version is not accepted now, so it can't be posted.");
  if(bundle.publications.some((p)=>p.platform===platform))return stop(`This post is already recorded as posted on ${x?"X":"Instagram"}.`);
  const problem=x?xProblem(version.content,await filesForX(bundle,version)):instagramProblem(version.content,(sha)=>bundle.media[sha]?.exact===true);
  return problem?stop(problem):{ok:true,version,platform,accountId:admin.accountId};
}
const TAKEN="This post is already being posted, or was posted. Reload the page.";

export async function schedulePost(_state:PublishState|null,form:FormData):Promise<PublishState>{
  const r=await ready(form);
  if(!r.ok)return r.state;
  const {plannedAt}=r.version.content,problem=scheduleProblem(plannedAt);
  if(problem)return no(problem);
  const saved=await reservePublish({version:r.version,platform:r.platform,requestedBy:r.accountId,runAt:plannedAt});
  if(!saved)return no(TAKEN);
  refresh();
  return {ok:true,message:`Scheduled: ${runWindow(plannedAt)}.`};
}

export async function cancelSchedule(_state:PublishState|null,form:FormData):Promise<PublishState>{
  if(!(await currentAdmin().catch(()=>null)))return no("Sign in as the reviewer first.");
  const postId=form.get("postId"),platform=platformOf(form);
  if(typeof postId!=="string"||!UUID.test(postId)||!platform)return no(OUT_OF_DATE);
  const canceled=await cancelScheduled(postId,platform);
  refresh();
  return canceled?{ok:true,message:"Schedule canceled. The app won't post it."}:no("It was not scheduled any more: it has started, or was canceled already.");
}

export async function postNow(_state:PublishState|null,form:FormData):Promise<PublishState>{
  const r=await ready(form);
  if(!r.ok)return r.state;
  const attempt=await reservePublish({version:r.version,platform:r.platform,requestedBy:r.accountId,runAt:null});
  if(!attempt)return no(TAKEN);
  const result=await runAttempt(attempt);
  refresh();
  return result;
}

export async function checkPublish(_state:PublishState|null,form:FormData):Promise<PublishState>{
  if(!(await currentAdmin().catch(()=>null)))return no("Sign in as the reviewer first.");
  const postId=form.get("postId"),platform=platformOf(form);
  if(typeof postId!=="string"||!UUID.test(postId)||!platform)return no(OUT_OF_DATE);
  const attempt=await latestPublishAttempt(postId,platform);
  if(!attempt)return no("There is nothing to check.");
  const result=await settleStuck(attempt);
  refresh();
  return result;
}
