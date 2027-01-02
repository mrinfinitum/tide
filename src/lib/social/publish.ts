import "server-only";
import {createHash} from "node:crypto";
import {SOCIAL_HOST,metaToken} from "./config";
import {signedMediaPath} from "./media-link";
import {instagramAccount,instagramProblem,publishInstagram,resolveContainer,sameCaption,type PublishOutcome} from "./meta-publish";
import {postedFromVersion} from "./posted";
import {POST_NOW_STUCK_MS,TOO_LATE_MS} from "./publish-times";
import {approvalOf,finishPublish,insertPublication,mediaBySha,mediaPreview,openPublishAttempts,recordAppPost,setPublishContainer,startScheduled,versionsById,
  type AppPlatform,type PostBundle,type PublishAttempt,type StoredVersion} from "./store";
import {xAccess} from "./x-connection";
import {findOnX,xPostUrl} from "./x-live";
import {X_SENDING,publishX,xProblem,type FileSource} from "./x-publish";
import {fileInfo,readPart,verifiedFiles} from "./x-store";

// Sends one reserved post to Instagram or X and records how it ended. Post now and the hourly timer both go through
// here, so both make the same checks at the moment of posting: still accepted, not already posted, not already live.

export interface PublishResult{ok:boolean;message:string;url?:string|null}
const NAMES:Record<AppPlatform,string>={instagram:"Instagram",x:"X"};
const LATE="It was more than 3 hours past its time, so it was not sent.";

async function settle(attempt:PublishAttempt,version:StoredVersion,label:string,outcome:PublishOutcome):Promise<PublishResult>{
  const {platform}=attempt,name=NAMES[platform];
  if(outcome.state==="unknown")return {ok:false,message:`${outcome.message} It may have been posted, so look at ${name} before doing anything else. The app won't post it again until that is settled.`};
  if(outcome.state==="failed"){
    await finishPublish(attempt.id,"failed",outcome.message);
    return {ok:false,message:`Not posted. ${outcome.message}`};
  }
  const notes:string[]=[];
  // Meta's is_ai_generated was false on three posts whose label does show on Instagram (checked 2 Jan 2027), so anything
  // but true means look, not that the label is missing.
  if(platform==="instagram"&&version.content.aiLabel&&outcome.aiLabel!==true)notes.push("Meta didn't confirm the AI label, so check that it shows on Instagram.");
  if(!outcome.url)notes.push("Its link could not be read, so add it to the Posted page by hand.");
  const message=[`Posted to ${name}.`,...notes].join(" ");
  try{
    // The notes are kept with the try, so the page still shows them after a reload.
    if(await finishPublish(attempt.id,"published",notes.join(" ")||null,outcome.mediaId)){
      await insertPublication({versionId:version.id,contentHash:version.contentHash,platform,url:outcome.url});
      if(outcome.url)await recordAppPost({...postedFromVersion(version.content,label,platform,outcome.postedAt??new Date().toISOString()),url:outcome.url,versionId:version.id});
    }
  }catch(error){
    console.error(`social: posted to ${name}, but the record could not be saved`,error);
    return {ok:true,message:`${message} The app's own record could not be saved. Don't post it again.`,url:outcome.url};
  }
  return {ok:true,message,url:outcome.url};
}

/** The files of a post that are stored here exactly, so X can be sent them: small ones whole, large ones in parts. */
export async function filesForX(bundle:PostBundle,version:StoredVersion):Promise<(sha256:string)=>boolean>{
  const exact=(sha:string)=>bundle.media[sha]?.exact===true;
  // The parts tables may not be there yet. Then only files small enough to be stored whole can go out.
  const inParts=await verifiedFiles(version.content.media.map((m)=>m.sha256).filter((sha)=>!exact(sha))).catch(()=>new Set<string>());
  return (sha)=>exact(sha)||inParts.has(sha);
}

async function fileSource(sha256:string):Promise<FileSource|null>{
  const info=(await mediaBySha([sha256])).get(sha256);
  if(!info)return null;
  if(info.exact)return {bytes:info.bytes,parts:1,read:async()=>(await mediaPreview(sha256))?.bytes??null};
  const stored=await fileInfo(sha256);
  if(!stored?.verified)return null;
  // Hashed again on the way out: the owner accepted one exact file, so a last part that doesn't complete it is withheld.
  const hash=createHash("sha256");
  return {bytes:info.bytes,parts:stored.parts,read:async(i)=>{
    const part=await readPart(sha256,i);
    if(part)hash.update(part);
    return part&&i===stored.parts-1&&hash.digest("hex")!==sha256?null:part;
  }};
}

type Ready={ok:true;send:()=>Promise<PublishOutcome>}|{ok:false;message:string;url?:string|null};

async function readyForInstagram(attempt:PublishAttempt,version:StoredVersion,bundle:PostBundle):Promise<Ready>{
  const token=metaToken(),secret=process.env.SOCIAL_API_TOKEN,{content}=version;
  if(!token||!secret)return {ok:false,message:"Meta is not connected on this deployment."};
  const problem=instagramProblem(content,(sha)=>bundle.media[sha]?.exact===true);
  if(problem)return {ok:false,message:problem};
  const account=await instagramAccount({token});
  if(!account.ok)return {ok:false,message:account.problem};
  const twin=account.recent.find((p)=>sameCaption(p.caption,content.captions.instagram));
  if(twin)return {ok:false,message:"Instagram already shows a post with this caption.",url:twin.url};
  const links=content.media.map((m)=>`https://${SOCIAL_HOST}${signedMediaPath(secret,m.sha256)}`);
  return {ok:true,send:()=>publishInstagram({token,account:account.id,content,links,onContainer:(id)=>setPublishContainer(attempt.id,id)})};
}

async function readyForX(attempt:PublishAttempt,version:StoredVersion,bundle:PostBundle):Promise<Ready>{
  const {content}=version,text=content.captions.x??"";
  const problem=xProblem(content,await filesForX(bundle,version));
  if(problem)return {ok:false,message:problem};
  const access=await xAccess();
  if(!access.ok)return {ok:false,message:access.problem};
  const twin=await findOnX(text);
  if(!twin.ok)return {ok:false,message:twin.problem};
  if(twin.post)return {ok:false,message:"X already shows a post with these words.",url:xPostUrl(twin.post.id)};
  const began=new Date();
  return {ok:true,send:()=>publishX({token:access.token,content,attemptId:attempt.id,file:fileSource,onReady:()=>setPublishContainer(attempt.id,X_SENDING),find:()=>findOnX(text,{since:began})})};
}

/** Publishes a try that is already marked started. */
export async function runAttempt(attempt:PublishAttempt):Promise<PublishResult>{
  const {platform}=attempt;
  const stop=async(message:string,url:string|null=null):Promise<PublishResult>=>{
    await finishPublish(attempt.id,"failed",message);
    return {ok:false,message:`Not posted. ${message}`,url};
  };
  const [version]=await versionsById([attempt.versionId]);
  const {approved,bundle}=version?await approvalOf(version):{approved:false,bundle:null};
  if(!version||!approved||!bundle||version.contentHash!==attempt.contentHash)return stop("This version is no longer accepted.");
  if(bundle.publications.some((p)=>p.platform===platform))return stop(`It is already recorded as posted on ${NAMES[platform]}.`);
  const ready=await (platform==="x"?readyForX:readyForInstagram)(attempt,version,bundle);
  return ready.ok?settle(attempt,version,bundle.label,await ready.send()):stop(ready.message,ready.url??null);
}

/** What became of an X try that never reported back. Only reads. */
async function resolveX(attempt:PublishAttempt,text:string,since:Date):Promise<PublishOutcome>{
  const found=await findOnX(text,{since});
  if(!found.ok)return {state:"unknown",message:found.problem};
  // By now the request ended minutes ago (POST_NOW_STUCK_MS), so a post that went out is on the account.
  return found.post?{state:"published",mediaId:found.post.id,url:xPostUrl(found.post.id),postedAt:found.post.postedAt,aiLabel:null}
    :{state:"failed",message:"X shows no such post on the account, so it was not posted."};
}

/** Settles a try that never reported back, by asking the platform what became of it. Publishes nothing. */
export async function settleStuck(attempt:PublishAttempt,now=new Date()):Promise<PublishResult>{
  if(attempt.state!=="started"||!attempt.startedAt)return {ok:false,message:"This is already settled. Reload the page."};
  if(now.getTime()-Date.parse(attempt.startedAt)<POST_NOW_STUCK_MS)return {ok:false,message:"It may still be running. Wait a few minutes, then check again."};
  const name=NAMES[attempt.platform],token=metaToken();
  if(attempt.platform==="instagram"&&!token)return {ok:false,message:"Meta is not connected on this deployment."};
  const [version]=await versionsById([attempt.versionId]);
  if(!version)return {ok:false,message:"This version no longer exists."};
  const {bundle}=await approvalOf(version),since=new Date(attempt.startedAt);
  // The container's id (or X_SENDING) is stored before anything is published, so without one nothing went out.
  return settle(attempt,version,bundle?.label??"Post",!attempt.containerId?{state:"failed",message:`It stopped before reaching ${name}.`}
    :attempt.platform==="x"?await resolveX(attempt,version.content.captions.x??"",since)
    :await resolveContainer({token:token!,container:attempt.containerId,caption:version.content.captions.instagram??"",since}));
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
