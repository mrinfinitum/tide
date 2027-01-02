import "server-only";
import {asObject,asRows,asText,xCall,type Fetch,type Json} from "./x-api";
import {xAccess} from "./x-connection";
import {markChecked,markMissing,saveXPosts,storedXPosts,type XMedia,type XPost} from "./x-store";

// What is live on the X account. X charges for each post it returns ($0.001 for our own, and $0.005 for each picture or
// video with it), so posts are read once and stored. The usual check asks only for posts newer than the newest stored one.

const PAGE=100,MAX_PAGES=10;
/** What a full check costs per stored post, roughly: the post and one picture. */
export const X_READ_COST=0.006;
/** X's picture server. Only these addresses are stored or fetched. */
export const X_PICTURE=/^https:\/\/pbs\.twimg\.com\//;
export const xPostUrl=(id:string)=>`https://x.com/frontier_drift/status/${id}`;

const ENTITIES:Record<string,string>={"&amp;":"&","&lt;":"<","&gt;":">"};
/** A post's own words. X writes &, < and > as codes, and adds a t.co link to each picture or video at the end. */
export const ownText=(text:string,hasMedia:boolean)=>(hasMedia?text.replace(/(\s*https:\/\/t\.co\/\w+)+\s*$/,""):text).replace(/&(amp|lt|gt);/g,(e)=>ENTITIES[e]);
const plain=(v:string)=>v.normalize("NFC").replace(/\s+/g," ").trim();
/** Whether two texts say the same thing, spacing aside. Empty never matches. */
export const sameText=(a:string,b:string)=>plain(a)!==""&&plain(a)===plain(b);

const picture=(m:Json):string|null=>{const url=asText(m.url)??asText(m.preview_image_url);return url&&X_PICTURE.test(url)?url:null;};
/** One page of X's answer as posts. A post without an id or a time is left out. */
export function readPage(body:Json):Omit<XPost,"missingAt">[]{
  const media=new Map(asRows(asObject(body.includes).media).map((m)=>[asText(m.media_key),m]));
  return asRows(body.data).flatMap((p)=>{
    const id=asText(p.id),at=Date.parse(asText(p.created_at)??"");
    if(!id||!Number.isFinite(at))return [];
    const keys=asObject(p.attachments).media_keys,all:XMedia[]=(Array.isArray(keys)?keys:[]).flatMap((k)=>{
      const m=media.get(asText(k));
      return m?[{key:asText(k)!,type:asText(m.type)??"photo",picture:picture(m)}]:[];
    });
    // note_post holds the whole text of a post over 280 characters.
    const text=asText(asObject(p.note_post).text)??asText(p.text)??"";
    return [{id,text:ownText(text,all.length>0),postedAt:new Date(at).toISOString(),media:all}];
  });
}

export type SyncResult={ok:true;added:number;gone:number}|{ok:false;problem:string};
/** Reads new posts and stores them. With full, reads every post again, and marks the ones that are gone. */
export async function syncX(o:{full?:boolean;fetcher?:Fetch}={}):Promise<SyncResult>{
  const access=await xAccess({fetcher:o.fetcher});
  if(!access.ok)return access;
  const known=await storedXPosts(1000),newest=o.full?undefined:known[0]?.id,seen:Omit<XPost,"missingAt">[]=[];
  let next:string|null=null,complete=false;
  for(let page=0;page<MAX_PAGES;page++){
    const answer=await xCall({token:access.token,fetcher:o.fetcher},"GET",`users/${access.userId}/tweets`,{query:{max_results:String(PAGE),exclude:"retweets","post.fields":"created_at,attachments,note_post",
      expansions:"attachments.media_keys","media.fields":"type,url,preview_image_url",...(newest?{since_id:newest}:{}),...(next?{pagination_token:next}:{})}});
    if(!answer.ok)return {ok:false,problem:answer.problem};
    const posts=readPage(answer.body);
    await saveXPosts(posts);
    seen.push(...posts);
    next=asText(asObject(answer.body.meta).next_token);
    if(!next){complete=true;break;}
  }
  // Only a check that reached the end, and returned something, can say a post is gone.
  const oldest=seen.at(-1)?.postedAt;
  const gone=o.full&&oldest?await markMissing(seen.map((p)=>p.id),complete?"2006-01-01T00:00:00Z":oldest):0;
  await markChecked();
  const before=new Set(known.map((p)=>p.id));
  return {ok:true,added:seen.filter((p)=>!before.has(p.id)).length,gone};
}

/** The live post with these words, after looking for new posts. since leaves out older ones. */
export async function findOnX(text:string,o:{since?:Date;fetcher?:Fetch}={}):Promise<{ok:true;post:XPost|null}|{ok:false;problem:string}>{
  const synced=await syncX({fetcher:o.fetcher});
  if(!synced.ok)return synced;
  const from=o.since?o.since.getTime()-60_000:0;
  return {ok:true,post:(await storedXPosts(1000)).find((p)=>!p.missingAt&&Date.parse(p.postedAt)>=from&&sameText(p.text,text))??null};
}
