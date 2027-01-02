"use server";
import {refresh} from "next/cache";
import {currentAdmin} from "@/lib/account/admin";
import {UUID,SHA256} from "@/lib/social/api";
import {SOCIAL_HOST,metaToken} from "@/lib/social/config";
import {signedMediaPath} from "@/lib/social/media-link";
import {instagramAccount,instagramProblem,publishInstagram,resolveContainer,sameCaption,type PublishOutcome} from "@/lib/social/meta-publish";
import {postedFromVersion} from "@/lib/social/posted";
import {POST_NOW_STUCK_MS} from "@/lib/social/post-now";
import {approvalOf,claimPublish,finishPublish,insertPublication,latestPublishAttempt,recordAppPost,setPublishContainer,versionsById,type PublishAttempt,type StoredVersion} from "@/lib/social/store";

// "Post now": publishes an accepted picture post to Instagram when the owner presses the button. In order: the owner is
// signed in, this exact version is accepted, the owner confirmed it isn't booked elsewhere, Instagram doesn't already
// show it, and the post is reserved in the database. Only then is Meta asked to publish, once.

export interface PostNowState{ok:boolean;message:string;url?:string|null}
const no=(message:string):PostNowState=>({ok:false,message});

/** Records how a try ended, and the live post when there is one. */
async function settle(attempt:PublishAttempt,version:StoredVersion,label:string,outcome:PublishOutcome):Promise<PostNowState>{
  if(outcome.state==="unknown")return no(`${outcome.message} It may have been posted, so look at Instagram before doing anything else. This page won't post it again until that is settled.`);
  if(outcome.state==="failed"){
    await finishPublish(attempt.id,"failed",outcome.message);
    refresh();
    return no(`Not posted. ${outcome.message}`);
  }
  const notes:string[]=[];
  if(version.content.aiLabel&&outcome.aiLabel!==true)notes.push(outcome.aiLabel===false?"Instagram shows no AI label on it: add the label in Instagram.":"Check on Instagram that the AI label shows.");
  if(!outcome.url)notes.push("Its link could not be read, so add it to the Posted page by hand.");
  const message=["Posted to Instagram.",...notes].join(" ");
  try{
    // The notes are kept with the try, so the page still shows them after a reload.
    if(await finishPublish(attempt.id,"published",notes.join(" ")||null,outcome.mediaId)){
      await insertPublication({versionId:version.id,contentHash:version.contentHash,platform:"instagram",url:outcome.url});
      if(outcome.url)await recordAppPost({...postedFromVersion(version.content,label,"instagram",outcome.postedAt??new Date().toISOString()),url:outcome.url,versionId:version.id});
    }
  }catch(error){
    console.error("social: posted to Instagram, but the record could not be saved",error);
    return {ok:true,message:`${message} The app's own record could not be saved. Don't post it again.`,url:outcome.url};
  }
  refresh();
  return {ok:true,message,url:outcome.url};
}

export async function postNow(_state:PostNowState|null,form:FormData):Promise<PostNowState>{
  const admin=await currentAdmin().catch(()=>null);
  if(!admin)return no("Sign in as the reviewer first.");
  const versionId=form.get("versionId"),shownHash=form.get("contentHash");
  if(typeof versionId!=="string"||!UUID.test(versionId)||typeof shownHash!=="string"||!SHA256.test(shownHash))return no("This form is out of date. Reload the page.");
  if(form.get("notBooked")!=="yes")return no("Confirm first that it isn't booked in Business Suite.");
  const token=metaToken(),secret=process.env.SOCIAL_API_TOKEN;
  if(!token||!secret)return no("Meta is not connected on this deployment.");
  const [version]=await versionsById([versionId]);
  if(!version||version.contentHash!==shownHash)return no("This version changed after the page was opened. Reload the page.");
  const {approved,bundle}=await approvalOf(version);
  if(!approved||!bundle)return no("This version is not accepted now, so it can't be posted.");
  if(bundle.publications.some((p)=>p.platform==="instagram"))return no("This post is already recorded as posted on Instagram.");
  const problem=instagramProblem(version.content,(sha)=>bundle.media[sha]?.exact===true);
  if(problem)return no(problem);

  const account=await instagramAccount({token});
  if(!account.ok)return no(`Not posted. ${account.problem}`);
  const caption=version.content.captions.instagram??"";
  const twin=account.recent.find((p)=>sameCaption(p.caption,caption));
  if(twin)return {ok:false,message:"Not posted. Instagram already shows a post with this caption.",url:twin.url};

  const attempt=await claimPublish({postId:version.postId,versionId,contentHash:version.contentHash,startedBy:admin.accountId});
  if(!attempt)return no("This post is already being posted, or was posted. Reload the page.");
  const links=version.content.media.map((m)=>`https://${SOCIAL_HOST}${signedMediaPath(secret,m.sha256)}`);
  return settle(attempt,version,bundle.label,await publishInstagram({token,account:account.id,content:version.content,links,onContainer:(id)=>setPublishContainer(attempt.id,id)}));
}

/** Settles a try that never reported back, by asking Instagram what became of it. Publishes nothing. */
export async function checkPostNow(_state:PostNowState|null,form:FormData):Promise<PostNowState>{
  if(!(await currentAdmin().catch(()=>null)))return no("Sign in as the reviewer first.");
  const postId=form.get("postId"),token=metaToken();
  if(typeof postId!=="string"||!UUID.test(postId))return no("This form is out of date. Reload the page.");
  if(!token)return no("Meta is not connected on this deployment.");
  const attempt=await latestPublishAttempt(postId);
  if(!attempt||attempt.state!=="started")return no("This is already settled. Reload the page.");
  if(Date.now()-Date.parse(attempt.startedAt)<POST_NOW_STUCK_MS)return no("It may still be running. Wait a few minutes, then check again.");
  const [version]=await versionsById([attempt.versionId]);
  if(!version)return no("This version no longer exists.");
  const {bundle}=await approvalOf(version);
  // The container's id is stored before anything is published, so without one nothing went out.
  const outcome:PublishOutcome=attempt.containerId
    ?await resolveContainer({token,container:attempt.containerId,caption:version.content.captions.instagram??"",since:new Date(attempt.startedAt)})
    :{state:"failed",message:"It stopped before reaching Instagram."};
  return settle(attempt,version,bundle?.label??"Post",outcome);
}
