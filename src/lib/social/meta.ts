import "server-only";

// Reads Frontier Drift's own Facebook Page and Instagram account through Meta's Graph API, with the key of the
// "Frontier Drift Publisher" system user (META_PUBLISH_TOKEN). This module only reads: every call is a GET. Publishing is
// in meta-publish.ts, deleting in meta-delete.ts, and nothing in this app edits a live post. The key goes in a header, never in an address, and is removed from any
// error text. Meta's "paging" links carry a key, so they are never returned.
//
// Docs: developers.facebook.com/docs/graph-api (v27.0, 4 Nov 2026), /docs/instagram-platform/reference/instagram-media

export const META_GRAPH_VERSION="v27.0";
export const META_GRAPH_URL=`https://graph.facebook.com/${META_GRAPH_VERSION}`;
/** The Frontier Drift Facebook Page. Its linked Instagram account is read from the Page itself. */
export const META_PAGE_ID="1519910324537793";
/** What the key was given: read both accounts, and publish to them (meta-publish.ts). */
export const META_PERMISSIONS=["instagram_basic","instagram_content_publish","pages_manage_posts","pages_read_engagement","pages_show_list"] as const;
/** How many posts each list holds, newest first. */
export const META_LIST_LIMIT=50;
const TIMEOUT_MS=10_000;

export type MetaResult<T>={ok:true;data:T}|{ok:false;problem:string;code:number|null};
export interface MetaPost{id:string;url:string|null;text:string|null;at:string|null;kind:string|null;aiLabel:boolean|null;
  /** On Meta's own picture servers, for a limited time. Null when Meta gives none. */
  picture:string|null}
export interface MetaInstagram{id:string;username:string;posts:number|null;followers:number|null}
export interface MetaOverview{
  checkedAt:string;
  permissions:MetaResult<{granted:string[];missing:string[]}>;
  page:MetaResult<{name:string;instagram:MetaInstagram|null}>;
  facebookPosts:MetaResult<MetaPost[]>;
  facebookScheduled:MetaResult<MetaPost[]>;
  instagramPosts:MetaResult<MetaPost[]>;
  /** Posts made through the API in the last 24 hours, against Meta's limit. */
  instagramQuota:MetaResult<{used:number;total:number|null}>;
}

type Json=Record<string,unknown>;
export type Fetch=typeof fetch;
export const metaObject=(v:unknown):Json=>v&&typeof v==="object"&&!Array.isArray(v)?v as Json:{};
export const metaText=(v:unknown):string|null=>typeof v==="string"&&v?v:null;
const count=(v:unknown):number|null=>typeof v==="number"&&Number.isFinite(v)?v:null;
export const metaRows=(v:unknown):Json[]=>Array.isArray(metaObject(v).data)?(metaObject(v).data as unknown[]).map(metaObject):[];
const link=(v:unknown):string|null=>{const s=metaText(v);return s&&/^https:\/\/(www\.)?(facebook|instagram)\.com\//.test(s)?s:null;};

/** Meta writes times as "2027-01-01T18:00:00+0000" or as Unix seconds. Null when it is neither. */
export function metaTime(v:unknown):string|null{
  const ms=typeof v==="number"?v*1000:typeof v==="string"?Date.parse(/^\d+$/.test(v)?new Date(Number(v)*1000).toISOString():v.replace(/([+-]\d{2})(\d{2})$/,"$1:$2")):NaN;
  return Number.isFinite(ms)?new Date(ms).toISOString():null;
}

/** What a Meta error means, in plain words, followed by Meta's own message with the key taken out. */
export function explainMeta(raw:unknown,status:number,token:string):string{
  const error=metaObject(raw),code=count(error.code);
  const message=(metaText(error.error_user_msg)??metaText(error.message)??`HTTP ${status}`).split(token).join("[key]").slice(0,400);
  const meaning=code===190||code===102?"The key is not valid (expired, revoked or copied wrong)."
    :code===10||code===283||(code!==null&&code>=200&&code<300)?"The key is not allowed to do this."
    :code===4||code===17||code===32||code===613||code===80001?"Meta's request limit was reached. Try again later."
    :"Meta refused the request.";
  return `${meaning} Meta says: ${message}`;
}

/** One GET to Meta. A failure comes back as words the owner can read, never with the key in them. */
export async function metaRead(token:string,path:string,params:Record<string,string>,fetcher:Fetch=fetch):Promise<MetaResult<Json>>{
  const url=new URL(`${META_GRAPH_URL}/${path}`);
  for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
  try{
    const response=await fetcher(url,{method:"GET",headers:{authorization:`Bearer ${token}`},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(TIMEOUT_MS)});
    const body=metaObject(await response.json().catch(()=>null));
    if(response.ok&&!body.error)return {ok:true,data:body};
    return {ok:false,code:count(metaObject(body.error).code),problem:explainMeta(body.error,response.status,token)};
  }catch{
    return {ok:false,code:null,problem:"Meta did not answer."};
  }
}

const map=<A,B>(r:MetaResult<A>,f:(a:A)=>B):MetaResult<B>=>r.ok?{ok:true,data:f(r.data)}:r;
const facebookPost=(r:Json,time:unknown):MetaPost=>({id:metaText(r.id)??"",url:link(r.permalink_url),text:metaText(r.message),at:metaTime(time),kind:null,aiLabel:null,picture:metaText(r.full_picture)});
const INSTAGRAM_KINDS:Record<string,string>={CAROUSEL_ALBUM:"Carousel",IMAGE:"Post",VIDEO:"Video"};
const instagramPost=(r:Json):MetaPost=>({id:metaText(r.id)??"",url:link(r.permalink),text:metaText(r.caption),at:metaTime(r.timestamp),
  kind:r.media_product_type==="REELS"?"Reel":INSTAGRAM_KINDS[metaText(r.media_type)??""]??null,aiLabel:typeof r.is_ai_generated==="boolean"?r.is_ai_generated:null,
  // A video's media_url is the video itself: its still is thumbnail_url.
  picture:metaText(r.thumbnail_url)??(r.media_type==="VIDEO"?null:metaText(r.media_url))});

/** Everything the key can see. Each part succeeds or fails on its own, and a failed part says why. */
export async function metaOverview(token:string,fetcher:Fetch=fetch,now=new Date()):Promise<MetaOverview>{
  const limit=String(META_LIST_LIMIT);
  const [permissions,page]=await Promise.all([
    metaRead(token,"me/permissions",{},fetcher),
    metaRead(token,META_PAGE_ID,{fields:"name,access_token,instagram_business_account{id,username,media_count,followers_count}"},fetcher),
  ]);
  // The Page's own lists need the Page's key, which Meta gives to a user of that Page. It stays in this function.
  const pageToken=page.ok?metaText(page.data.access_token):null;
  const ig=page.ok?metaObject(page.data.instagram_business_account):{};
  const igId=metaText(ig.id);
  const noPage:MetaResult<never>=page.ok?{ok:false,code:null,problem:"Meta gave no access to the Page's posts."}:page;
  const noInstagram:MetaResult<never>=page.ok?{ok:false,code:null,problem:"Meta shows no Instagram account linked to the Page."}:page;
  const [facebook,scheduled,instagram,quota]=await Promise.all([
    pageToken?metaRead(pageToken,`${META_PAGE_ID}/published_posts`,{fields:"id,message,created_time,permalink_url,full_picture",limit},fetcher):noPage,
    pageToken?metaRead(pageToken,`${META_PAGE_ID}/scheduled_posts`,{fields:"id,message,scheduled_publish_time,permalink_url,full_picture",limit},fetcher):noPage,
    igId?metaRead(token,`${igId}/media`,{fields:"id,caption,media_type,media_product_type,permalink,timestamp,is_ai_generated,media_url,thumbnail_url",limit},fetcher):noInstagram,
    igId?metaRead(token,`${igId}/content_publishing_limit`,{fields:"quota_usage,config"},fetcher):noInstagram,
  ]);
  return {
    checkedAt:now.toISOString(),
    permissions:map(permissions,(b)=>{
      const granted=metaRows(b).filter((r)=>r.status==="granted").flatMap((r)=>metaText(r.permission)??[]);
      return {granted,missing:META_PERMISSIONS.filter((p)=>!granted.includes(p))};
    }),
    page:map(page,(b)=>({name:metaText(b.name)??"",instagram:igId?{id:igId,username:metaText(ig.username)??"",posts:count(ig.media_count),followers:count(ig.followers_count)}:null})),
    facebookPosts:map(facebook,(b)=>metaRows(b).map((r)=>facebookPost(r,r.created_time))),
    facebookScheduled:map(scheduled,(b)=>metaRows(b).map((r)=>facebookPost(r,r.scheduled_publish_time))),
    instagramPosts:map(instagram,(b)=>metaRows(b).map(instagramPost)),
    instagramQuota:map(quota,(b)=>{const r=metaRows(b)[0]??{};return {used:count(r.quota_usage)??0,total:count(metaObject(r.config).quota_total)};}),
  };
}
