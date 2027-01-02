import "server-only";
import type {Content} from "./content";
import type {PublishOutcome} from "./meta-publish";
import {xPostTime} from "./posted";
import {xLink} from "./rules";
import {asObject,asText,xCall,type Fetch,type XResult} from "./x-api";
import {xPostUrl} from "./x-live";

// Publishes one accepted post to X: uploads the pictures or the video (nothing is public yet), adds the alt text, then
// creates the post. Only src/lib/social/publish.ts calls this, after it has checked the owner's Accept and reserved the post.
//
// Creating the post is never repeated. When X's answer is unclear, the account's own posts are read instead. An outcome is
// "failed" only when nothing was posted.

/** Stored on a try right before its post is created, so a try without it certainly posted nothing. */
export const X_SENDING="sending";
export const X_ALT_MAX=1000;
export const X_PICTURES_MAX=4;
const IMAGE_MAX_BYTES=5*1024*1024;
const PROCESSING_MS=150_000;

/** A stored file, read one part at a time so a whole video is never held in memory. Each part is at most 3 MB. */
export interface FileSource{bytes:number;parts:number;read:(position:number)=>Promise<Uint8Array|null>}
interface Io{token:string;fetcher?:Fetch;wait?:(ms:number)=>Promise<void>}
const pause=(ms:number)=>new Promise<void>((done)=>setTimeout(done,ms));

/** Why this content can't go out on X from the app, or null when it can. hasFile: the exact file is stored here. */
export function xProblem(c:Content,hasFile:(sha256:string)=>boolean):string|null{
  if(!c.platforms.includes("x"))return "This post is not planned for X.";
  if(c.placement==="story")return "X has no stories.";
  const videos=c.media.filter((m)=>m.mime==="video/mp4").length;
  if(videos&&c.media.length>1)return "The app posts one video, or up to 4 pictures, not a mix.";
  if(c.media.length>X_PICTURES_MAX)return `The app posts up to ${X_PICTURES_MAX} pictures to X. This post has ${c.media.length}, so it goes out by hand.`;
  const text=c.captions.x??"",link=xLink(text);
  if(link)return `The X caption has a link or web address (“${link}”), which costs $0.20 instead of $0.015. Reword it and accept the new version.`;
  if(!text.trim())return "The X caption is empty.";
  if(c.media.some((m)=>m.alt.length>X_ALT_MAX))return `The alt text is over X's ${X_ALT_MAX} characters.`;
  if(!c.media.every((m)=>hasFile(m.sha256)))return videos?"The full-size video is not in this app yet. The social-media session has to upload it.":"The full-size picture is not stored in this app.";
  return null;
}

const upload=(r:XResult):{ok:true;id:string}|{ok:false;problem:string}=>!r.ok?r:asText(r.data.id)?{ok:true,id:asText(r.data.id)!}:{ok:false,problem:"X gave no id for the file."};

async function uploadPicture(io:Io,mime:string,file:FileSource):Promise<{ok:true;id:string}|{ok:false;problem:string}>{
  if(file.bytes>IMAGE_MAX_BYTES)return {ok:false,problem:"The picture is over X's 5 MB."};
  const bytes=await file.read(0);
  if(!bytes)return {ok:false,problem:"The stored picture could not be read."};
  const form=new FormData();
  form.set("media_category","tweet_image");
  form.set("media",new Blob([new Uint8Array(bytes)],{type:mime}),"picture");
  return upload(await xCall(io,"POST","media/upload",{form}));
}

async function uploadVideo(io:Io,mime:string,file:FileSource):Promise<{ok:true;id:string}|{ok:false;problem:string}>{
  const wait=io.wait??pause;
  const begun=upload(await xCall(io,"POST","media/upload/initialize",{json:{media_type:mime,media_category:"tweet_video",total_bytes:file.bytes}}));
  if(!begun.ok)return begun;
  for(let i=0;i<file.parts;i++){
    const bytes=await file.read(i);
    if(!bytes)return {ok:false,problem:"The stored video could not be read."};
    const form=new FormData();
    form.set("segment_index",String(i));
    form.set("media",new Blob([new Uint8Array(bytes)]),"part");
    const sent=await xCall(io,"POST",`media/upload/${begun.id}/append`,{form});
    if(!sent.ok)return sent;
  }
  let answer=await xCall(io,"POST",`media/upload/${begun.id}/finalize`),waited=0;
  for(;;){
    if(!answer.ok)return answer;
    const info=asObject(answer.data.processing_info),state=asText(info.state);
    if(!state||state==="succeeded")return begun;
    if(state==="failed")return {ok:false,problem:`X could not use the video. ${asText(asObject(info.error).message)??asText(asObject(info.error).detail)??""}`.trim()};
    if(waited>=PROCESSING_MS)return {ok:false,problem:"X took too long to get the video ready."};
    const ms=Math.min(15,Math.max(1,typeof info.check_after_secs==="number"?info.check_after_secs:5))*1000;
    await wait(ms);waited+=ms;
    answer=await xCall(io,"GET","media/upload",{query:{command:"STATUS",media_id:begun.id}});
  }
}

/**
 * Posts the content. onReady runs after the uploads and right before the post is created, and must succeed: from then on
 * a try that never reports back may have gone out. find looks for the post on the account when X's answer is unclear.
 */
export async function publishX(io:Io&{content:Content;attemptId:string;file:(sha256:string)=>Promise<FileSource|null>;onReady:()=>Promise<void>;
  find:()=>Promise<{ok:true;post:{id:string;postedAt:string}|null}|{ok:false}>}):Promise<PublishOutcome>{
  const {content:c}=io,wait=io.wait??pause;
  const failed=(message:string):PublishOutcome=>({state:"failed",message});
  const live=(id:string,postedAt:string|null):PublishOutcome=>({state:"published",mediaId:id,url:xPostUrl(id),postedAt,aiLabel:c.aiLabel});
  const ids:string[]=[];
  for(const m of c.media){
    const file=await io.file(m.sha256);
    if(!file)return failed("The full-size file could not be read.");
    const sent=m.mime==="video/mp4"?await uploadVideo(io,m.mime,file):await uploadPicture(io,m.mime,file);
    if(!sent.ok)return failed(sent.problem);
    if(m.mime!=="video/mp4"&&m.alt.trim()){
      const alt=await xCall(io,"POST","media/metadata",{json:{id:sent.id,metadata:{alt_text:{text:m.alt}}}});
      if(!alt.ok)return failed(`The alt text could not be added. ${alt.problem}`);
    }
    ids.push(sent.id);
  }
  try{await io.onReady();}catch{return failed("The app could not save its progress, so it stopped before posting.");}
  const made=await xCall(io,"POST","tweets",{json:{text:c.captions.x,media:{media_ids:ids},...(c.aiLabel?{made_with_ai:true}:{})},headers:{"idempotency-key":io.attemptId}});
  const id=made.ok?asText(made.data.id):null;
  if(id)return live(id,xPostTime(xPostUrl(id)));
  if(!made.ok&&made.refused)return failed(made.problem);
  for(let i=0;i<3;i++){
    await wait(5_000);
    const found=await io.find();
    if(found.ok&&found.post)return live(found.post.id,found.post.postedAt);
  }
  return {state:"unknown",message:made.ok?"X gave no id for the post.":made.problem};
}
