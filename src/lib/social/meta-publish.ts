import "server-only";
import type {Content} from "./content";
import {META_GRAPH_URL,META_PAGE_ID,explainMeta,metaObject,metaRead,metaRows,metaText,metaTime,type Fetch} from "./meta";

// Publishes one accepted picture post, or a carousel of pictures, to Instagram through Meta's Graph API. Meta's way is
// two steps: make a "container" (nothing is public yet, and it expires after 24 hours), then publish it. Only
// src/app/social/publish-actions.ts calls this, after it has checked the owner's Accept and reserved the post.
//
// Meta doesn't say what a repeated publish does, so it is never repeated: when the answer is unclear, the container's
// status is read instead. An outcome is "failed" only when nothing was posted for certain.
//
// Docs: developers.facebook.com/docs/instagram-platform/content-publishing and .../reference/ig-user/media

export const INSTAGRAM_CAPTION_MAX=2200;
export const INSTAGRAM_ALT_MAX=1000;
const POST_TIMEOUT_MS=30_000;
const STATUS_TRIES=10;
const STATUS_WAIT_MS=3_000;

export interface LiveInstagramPost{mediaId:string|null;url:string|null;postedAt:string|null;aiLabel:boolean|null}
export type PublishOutcome=({state:"published"}&LiveInstagramPost)|{state:"failed";message:string}|{state:"unknown";message:string};
interface Io{token:string;fetcher?:Fetch;wait?:(ms:number)=>Promise<void>}
const pause=(ms:number)=>new Promise<void>((done)=>setTimeout(done,ms));

/** Why this content can't go out with "Post now", or null when it can. */
export function instagramProblem(c:Content,exact:(sha256:string)=>boolean):string|null{
  if(!c.platforms.includes("instagram"))return "This post is not planned for Instagram.";
  if(c.placement!=="feed"||c.media.some((m)=>m.mime==="video/mp4"))return "Post now works for feed pictures only. Reels and stories are still posted by hand.";
  if(c.media.some((m)=>m.mime!=="image/jpeg"))return "Instagram takes JPEG pictures only.";
  if(!c.media.every((m)=>exact(m.sha256)))return "The full-size picture is not stored in this app.";
  if((c.captions.instagram??"").length>INSTAGRAM_CAPTION_MAX)return `The caption is over Instagram's ${INSTAGRAM_CAPTION_MAX} characters.`;
  if(c.media.some((m)=>m.alt.length>INSTAGRAM_ALT_MAX))return `The alt text is over Instagram's ${INSTAGRAM_ALT_MAX} characters.`;
  // Meta allows 4:5 to 1.91:1 and crops or refuses the rest.
  if(c.media.some((m)=>m.width/m.height<0.8||m.width/m.height>1.91))return "Instagram takes pictures from 4:5 to 1.91:1.";
  return null;
}

const plain=(value:string|null|undefined)=>(value??"").normalize("NFC").replace(/\s+/g," ").trim();
/** Whether two captions say the same thing. Spacing is ignored, since Instagram may change it. Empty never matches. */
export const sameCaption=(a:string|null|undefined,b:string|null|undefined)=>plain(a)!==""&&plain(a)===plain(b);

async function send(io:Io,path:string,fields:Record<string,string>):Promise<{ok:true;id:string}|{ok:false;problem:string;answered:boolean}>{
  try{
    const response=await (io.fetcher??fetch)(new URL(`${META_GRAPH_URL}/${path}`),{method:"POST",headers:{authorization:`Bearer ${io.token}`},
      body:new URLSearchParams(fields),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(POST_TIMEOUT_MS)});
    const body=metaObject(await response.json().catch(()=>null)),id=metaText(body.id);
    if(response.ok&&!body.error&&id)return {ok:true,id};
    return {ok:false,answered:Boolean(body.error),problem:explainMeta(body.error,response.status,io.token)};
  }catch{
    return {ok:false,answered:false,problem:"Meta did not answer."};
  }
}

/** The Instagram account linked to the Frontier Drift Page, and its newest posts. */
export async function instagramAccount(io:Io):Promise<{ok:true;id:string;recent:(LiveInstagramPost&{caption:string|null})[]}|{ok:false;problem:string}>{
  const page=await metaRead(io.token,META_PAGE_ID,{fields:"instagram_business_account{id}"},io.fetcher);
  if(!page.ok)return page;
  const id=metaText(metaObject(page.data.instagram_business_account).id);
  if(!id)return {ok:false,problem:"Meta shows no Instagram account linked to the Page."};
  const list=await metaRead(io.token,`${id}/media`,{fields:"id,caption,permalink,timestamp,is_ai_generated",limit:"50"},io.fetcher);
  if(!list.ok)return list;
  return {ok:true,id,recent:metaRows(list.data).map((r)=>({...livePost(r),caption:metaText(r.caption)}))};
}

const livePost=(r:Record<string,unknown>):LiveInstagramPost=>{
  const url=metaText(r.permalink);
  return {mediaId:metaText(r.id),url:url&&/^https:\/\/(www\.)?instagram\.com\//.test(url)?url:null,postedAt:metaTime(r.timestamp),aiLabel:typeof r.is_ai_generated==="boolean"?r.is_ai_generated:null};
};

const containerStatus=async(io:Io,container:string)=>{
  const r=await metaRead(io.token,container,{fields:"status_code"},io.fetcher);
  return r.ok?metaText(r.data.status_code):null;
};

/** The live post a published container became: the newest one with this caption since the try began. */
async function findPublished(io:Io,caption:string,since:Date):Promise<LiveInstagramPost>{
  const account=await instagramAccount(io);
  const match=account.ok?account.recent.find((p)=>sameCaption(p.caption,caption)&&p.postedAt!==null&&Date.parse(p.postedAt)>=since.getTime()-60_000):undefined;
  return match?{mediaId:match.mediaId,url:match.url,postedAt:match.postedAt,aiLabel:match.aiLabel}:{mediaId:null,url:null,postedAt:null,aiLabel:null};
}

/** What became of a try that never reported back. Only reads. */
export async function resolveContainer(io:Io&{container:string;caption:string;since:Date}):Promise<PublishOutcome>{
  const status=await containerStatus(io,io.container);
  if(status==="PUBLISHED")return {state:"published",...await findPublished(io,io.caption,io.since)};
  if(status==="FINISHED"||status==="ERROR"||status==="EXPIRED")return {state:"failed",message:"Instagram says it was not posted."};
  return {state:"unknown",message:status==="IN_PROGRESS"?"Instagram is still working on it.":"Meta could not say whether it was posted."};
}

/** Publishes the content. `onContainer` stores the container's id, and must succeed before anything is published. */
export async function publishInstagram(io:Io&{account:string;content:Content;links:string[];onContainer:(id:string)=>Promise<void>}):Promise<PublishOutcome>{
  const wait=io.wait??pause,began=new Date();
  const {content:c,account}=io,caption=c.captions.instagram??"";
  const failed=(message:string):PublishOutcome=>({state:"failed",message});
  const picture=(i:number):Record<string,string>=>({image_url:io.links[i],...(c.media[i].alt.trim()?{alt_text:c.media[i].alt}:{})});
  // The caption and the AI label go on the post itself: Meta refuses them on a carousel's slides.
  const post:Record<string,string>={...(caption?{caption}:{}),...(c.aiLabel?{is_ai_generated:"true"}:{})};

  let children:string[]=[];
  if(c.media.length>1){
    const made=await Promise.all(c.media.map((_,i)=>send(io,`${account}/media`,{...picture(i),is_carousel_item:"true"})));
    const bad=made.find((m)=>!m.ok);
    if(bad&&!bad.ok)return failed(bad.problem);
    children=made.flatMap((m)=>m.ok?[m.id]:[]);
  }
  const container=await send(io,`${account}/media`,children.length?{...post,media_type:"CAROUSEL",children:children.join(",")}:{...post,...picture(0)});
  if(!container.ok)return failed(container.problem);
  try{await io.onContainer(container.id);}catch{return failed("The app could not save its progress, so it stopped before posting.");}

  let status:string|null=null;
  for(let i=0;i<STATUS_TRIES;i++){
    status=await containerStatus(io,container.id);
    if(status==="FINISHED"||status==="ERROR"||status==="EXPIRED")break;
    await wait(STATUS_WAIT_MS);
  }
  if(status!=="FINISHED")return failed(status==="ERROR"||status==="EXPIRED"?"Instagram could not use the picture.":"Instagram took too long to get the picture ready.");

  const done=await send(io,`${account}/media_publish`,{creation_id:container.id});
  if(done.ok){
    const info=await metaRead(io.token,done.id,{fields:"id,permalink,timestamp,is_ai_generated"},io.fetcher);
    return {state:"published",...(info.ok?livePost(info.data):{url:null,postedAt:null,aiLabel:null}),mediaId:done.id};
  }
  // No id came back. The container's status says whether it went out. Without a clear refusal from Meta, "not yet
  // published" is not proof, because the request may still be running there.
  for(let i=0;i<3;i++){
    await wait(STATUS_WAIT_MS);
    const now=await resolveContainer({...io,container:container.id,caption,since:began});
    if(now.state==="published")return now;
    if(now.state==="failed"&&done.answered)return failed(done.problem);
  }
  return {state:"unknown",message:done.problem};
}
