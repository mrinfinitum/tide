"use server";
import {refresh} from "next/cache";
import {currentAdmin} from "@/lib/account/admin";
import {UUID,SHA256} from "@/lib/social/api";
import {socialHref} from "@/lib/social/config";
import {applyCopyEdits,copyEditsFromForm,ownerEditNote} from "@/lib/social/owner-edit";
import {checkContent} from "@/lib/social/rules";
import {addOwnerVersionAccepted,insertDecision,loadPosts,versionsById} from "@/lib/social/store";
import {decisionAllowed,standingReject,type Decision} from "@/lib/social/status";

// Accept, Reject with changes, and Reject completely. Each action checks the reviewer again (server actions can be called directly), then checks that
// the version is still its post's newest and that the hash matches what the page showed. Only then is the decision
// stored, with the time and the reviewer's account.

/** goTo: the page to open next. Set after every recorded decision: each one returns to the queue. */
export interface DecisionState{ok:boolean;message:string;goTo?:string}

/** The queue, told what was just decided and on which post, so it can say so. */
const queueAfter=async(done:"accepted"|"returned"|"dropped",postId:string)=>`${await socialHref("/")}?${done}=${postId}`;

async function decide(form:FormData,decision:Exclude<Decision,"accept">):Promise<DecisionState>{
  const admin=await currentAdmin().catch(()=>null);
  if(!admin)return {ok:false,message:"Sign in as the reviewer first."};
  const versionId=form.get("versionId"),shownHash=form.get("contentHash");
  if(typeof versionId!=="string"||!UUID.test(versionId)||typeof shownHash!=="string"||!SHA256.test(shownHash))return {ok:false,message:"This form is out of date. Reload the page."};
  const raw=form.get("changeRequest");
  const changeRequest=typeof raw==="string"?raw.replace(/\r\n?/g,"\n").trim().slice(0,4000):"";
  if(decision==="reject"&&!changeRequest)return {ok:false,message:"Say what should change."};
  const [version]=await versionsById([versionId]);
  if(!version)return {ok:false,message:"This version no longer exists."};
  const [bundle]=await loadPosts([version.postId]);
  const allowed=decisionAllowed(version,shownHash,bundle?.versions??[],bundle?.withdrawals??[]);
  if(!allowed.ok)return {ok:false,message:allowed.reason};
  await insertDecision({versionId,contentHash:version.contentHash,decision,changeRequest:changeRequest||null,decidedBy:admin.accountId});
  refresh();
  return {ok:true,message:decision==="drop"?`Rejected completely. v${version.number} will not be posted.`:`Sent back v${version.number} with your changes.`,
    goTo:await queueAfter(decision==="drop"?"dropped":"returned",version.postId)};
}

export async function rejectVersion(_state:DecisionState|null,form:FormData):Promise<DecisionState>{
  return decide(form,"reject");
}

/** Reject completely: the post is not to be posted in any version. The reason is optional. */
export async function dropVersion(_state:DecisionState|null,form:FormData):Promise<DecisionState>{
  return decide(form,"drop");
}

/**
 * Accept, with any words the owner changed in the previews: those changes to the copy (captions, YouTube title, alt
 * text) become the next version, which is accepted at once. Media, platforms and time are not editable here. With no
 * change, this is a plain Accept of the version shown.
 */
export async function acceptWithEdits(_state:DecisionState|null,form:FormData):Promise<DecisionState>{
  const admin=await currentAdmin().catch(()=>null);
  if(!admin)return {ok:false,message:"Sign in as the reviewer first."};
  const versionId=form.get("versionId"),shownHash=form.get("contentHash");
  if(typeof versionId!=="string"||!UUID.test(versionId)||typeof shownHash!=="string"||!SHA256.test(shownHash))return {ok:false,message:"This form is out of date. Reload the page."};
  const [version]=await versionsById([versionId]);
  if(!version)return {ok:false,message:"This version no longer exists."};
  const [bundle]=await loadPosts([version.postId]);
  const allowed=decisionAllowed(version,shownHash,bundle?.versions??[],bundle?.withdrawals??[]);
  if(!allowed.ok)return {ok:false,message:allowed.reason};
  const edited=applyCopyEdits(version.content,copyEditsFromForm(form,version.content));
  if(!edited.ok)return {ok:false,message:`Not saved: ${edited.errors.join(" ")}`};
  if(edited.hash===version.contentHash){
    // Sent back and not changed since: an Accept must say it means to, so a page left open can't accept it by mistake.
    if(form.get("acceptAnyway")!=="yes"&&standingReject(version,bundle?.decisions??[]))return {ok:false,message:`Not accepted: you rejected v${version.number} and it hasn't changed since. Reload the page to see what you asked for.`};
    await insertDecision({versionId,contentHash:version.contentHash,decision:"accept",changeRequest:null,decidedBy:admin.accountId});
    refresh();
    return {ok:true,message:`Accepted v${version.number}.`,goTo:await queueAfter("accepted",version.postId)};
  }
  const saved=await addOwnerVersionAccepted({postId:version.postId,basedOnNumber:version.number,content:edited.content,hash:edited.hash,
    flags:checkContent(edited.content),note:ownerEditNote(edited.changed,version.number),decidedBy:admin.accountId});
  if(!saved)return {ok:false,message:"A newer version arrived while you were editing. Reload and review that one."};
  refresh();
  return {ok:true,message:`Accepted v${saved.number} with your edits${edited.changed.length?` (${edited.changed.join(", ")})`:""}.`,goTo:await queueAfter("accepted",version.postId)};
}
