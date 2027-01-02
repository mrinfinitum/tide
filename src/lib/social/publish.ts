import "server-only";
import {SOCIAL_HOST,metaToken} from "./config";
import {signedMediaPath} from "./media-link";
import {instagramAccount,instagramProblem,publishInstagram,resolveContainer,sameCaption,type PublishOutcome} from "./meta-publish";
import {postedFromVersion} from "./posted";
import {POST_NOW_STUCK_MS,TOO_LATE_MS} from "./publish-times";
import {approvalOf,finishPublish,insertPublication,openPublishAttempts,recordAppPost,setPublishContainer,startScheduled,versionsById,type PublishAttempt,type StoredVersion} from "./store";

// Sends one reserved post to Instagram and records how it ended. Post now and the hourly timer both go through here, so
// both make the same checks at the moment of posting: still accepted, not already posted, not already live.

export interface PublishResult{ok:boolean;message:string;url?:string|null}
const LATE="It was more than 3 hours past its time, so it was not sent.";

async function settle(attempt:PublishAttempt,version:StoredVersion,label:string,outcome:PublishOutcome):Promise<PublishResult>{
  if(outcome.state==="unknown")return {ok:false,message:`${outcome.message} It may have been posted, so look at Instagram before doing anything else. The app won't post it again until that is settled.`};
  if(outcome.state==="failed"){
    await finishPublish(attempt.id,"failed",outcome.message);
    return {ok:false,message:`Not posted. ${outcome.message}`};
  }
  const notes:string[]=[];
  // Meta's is_ai_generated was false on three posts whose label does show on Instagram (checked 2 Jan 2027), so anything
  // but true means look, not that the label is missing.
  if(version.content.aiLabel&&outcome.aiLabel!==true)notes.push("Meta didn't confirm the AI label, so check that it shows on Instagram.");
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
  return {ok:true,message,url:outcome.url};
}

/** Publishes a try that is already marked started. */
export async function runAttempt(attempt:PublishAttempt):Promise<PublishResult>{
  const stop=async(message:string,url:string|null=null):Promise<PublishResult>=>{
    await finishPublish(attempt.id,"failed",message);
    return {ok:false,message:`Not posted. ${message}`,url};
  };
  const token=metaToken(),secret=process.env.SOCIAL_API_TOKEN;
  if(!token||!secret)return stop("Meta is not connected on this deployment.");
  const [version]=await versionsById([attempt.versionId]);
  const {approved,bundle}=version?await approvalOf(version):{approved:false,bundle:null};
  if(!version||!approved||!bundle||version.contentHash!==attempt.contentHash)return stop("This version is no longer accepted.");
  if(bundle.publications.some((p)=>p.platform==="instagram"))return stop("It is already recorded as posted on Instagram.");
  const problem=instagramProblem(version.content,(sha)=>bundle.media[sha]?.exact===true);
  if(problem)return stop(problem);
  const account=await instagramAccount({token});
  if(!account.ok)return stop(account.problem);
  const twin=account.recent.find((p)=>sameCaption(p.caption,version.content.captions.instagram));
  if(twin)return stop("Instagram already shows a post with this caption.",twin.url);
  const links=version.content.media.map((m)=>`https://${SOCIAL_HOST}${signedMediaPath(secret,m.sha256)}`);
  return settle(attempt,version,bundle.label,await publishInstagram({token,account:account.id,content:version.content,links,onContainer:(id)=>setPublishContainer(attempt.id,id)}));
}

/** Settles a try that never reported back, by asking Instagram what became of it. Publishes nothing. */
export async function settleStuck(attempt:PublishAttempt,now=new Date()):Promise<PublishResult>{
  if(attempt.state!=="started"||!attempt.startedAt)return {ok:false,message:"This is already settled. Reload the page."};
  if(now.getTime()-Date.parse(attempt.startedAt)<POST_NOW_STUCK_MS)return {ok:false,message:"It may still be running. Wait a few minutes, then check again."};
  const token=metaToken();
  if(!token)return {ok:false,message:"Meta is not connected on this deployment."};
  const [version]=await versionsById([attempt.versionId]);
  if(!version)return {ok:false,message:"This version no longer exists."};
  const {bundle}=await approvalOf(version);
  // The container's id is stored before anything is published, so without one nothing went out.
  return settle(attempt,version,bundle?.label??"Post",attempt.containerId
    ?await resolveContainer({token,container:attempt.containerId,caption:version.content.captions.instagram??"",since:new Date(attempt.startedAt)})
    :{state:"failed",message:"It stopped before reaching Instagram."});
}

/** The timer's work: settles stuck tries, then sends every scheduled post that is due, one at a time. */
export async function runDue(now=new Date()):Promise<{id:string;ok:boolean;message:string}[]>{
  const out:{id:string;ok:boolean;message:string}[]=[];
  for(const open of await openPublishAttempts(now)){
    try{
      let result:PublishResult;
      if(open.state==="started"){
        if(!open.startedAt||now.getTime()-Date.parse(open.startedAt)<POST_NOW_STUCK_MS)continue;
        result=await settleStuck(open,now);
      }else{
        // Null when the owner canceled it, or another run took it, since the list was read.
        const mine=await startScheduled(open.id);
        if(!mine)continue;
        if(now.getTime()-Date.parse(mine.runAt)>TOO_LATE_MS){await finishPublish(mine.id,"failed",LATE);result={ok:false,message:`Not posted. ${LATE}`};}
        else result=await runAttempt(mine);
      }
      out.push({id:open.id,ok:result.ok,message:result.message});
    }catch(error){
      console.error("social: scheduled post failed",open.id,error);
      out.push({id:open.id,ok:false,message:"The try stopped with an error."});
    }
  }
  return out;
}
