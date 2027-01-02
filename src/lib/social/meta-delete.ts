import "server-only";
import {META_GRAPH_URL,META_PAGE_ID,explainMeta,metaObject,metaRead,metaRows,metaText,type Fetch} from "./meta";

// Deletes one live Instagram post through Meta's Graph API: DELETE /{media id}. Meta documents it for posts, whole
// carousels, reels and stories, and the key needs instagram_manage_contents. Meta doesn't say a deleted post can be
// brought back, so treat it as final. Only src/app/social/takedown-actions.ts calls this, on the owner's press.
//
// Docs: developers.facebook.com/docs/instagram-platform/reference/instagram-media (Deleting), /docs/permissions

export const DELETE_PERMISSION="instagram_manage_contents";
const DELETE_TIMEOUT_MS=20_000;
const PAGE=100,MAX_PAGES=10;

/** deleted only when Instagram said so, or no longer lists the post. Otherwise it may still be live. */
export type DeleteOutcome={deleted:true}|{deleted:false;message:string};
interface Io{token:string;fetcher?:Fetch}

/** Whether the key may delete Instagram posts. False when Meta can't say. */
export async function canDeleteInstagram({token,fetcher}:Io):Promise<boolean>{
  const r=await metaRead(token,"me/permissions",{},fetcher);
  return r.ok&&metaRows(r.data).some((p)=>p.permission===DELETE_PERMISSION&&p.status==="granted");
}

/** The code in an Instagram link: /p/CODE/, /reel/CODE/, with or without the account name before it. */
export const instagramCode=(url:string|null):string|null=>/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(?:p|reel|tv)\/([\w-]+)/.exec(url??"")?.[1]??null;

/** Finds the post among the account's own live posts. null: Instagram's whole list was read and it isn't there. */
async function findLive(io:Io,code:string):Promise<{ok:true;id:string|null}|{ok:false;problem:string}>{
  const page=await metaRead(io.token,META_PAGE_ID,{fields:"instagram_business_account{id}"},io.fetcher);
  if(!page.ok)return page;
  const account=metaText(metaObject(page.data.instagram_business_account).id);
  if(!account)return {ok:false,problem:"Meta shows no Instagram account linked to the Page."};
  let after:string|null=null;
  for(let i=0;i<MAX_PAGES;i++){
    const list=await metaRead(io.token,`${account}/media`,{fields:"id,permalink",limit:String(PAGE),...(after?{after}:{})},io.fetcher);
    if(!list.ok)return list;
    const match=metaRows(list.data).find((r)=>instagramCode(metaText(r.permalink))===code);
    if(match)return {ok:true,id:metaText(match.id)};
    const paging=metaObject(list.data.paging);
    after=paging.next?metaText(metaObject(paging.cursors).after):null;
    if(!after)return {ok:true,id:null};
  }
  return {ok:false,problem:"The post is too far back in Instagram's list."};
}

export async function deleteInstagram(io:Io&{url:string}):Promise<DeleteOutcome>{
  const code=instagramCode(io.url);
  if(!code)return {deleted:false,message:"Its Instagram link could not be read."};
  const live=await findLive(io,code);
  if(!live.ok)return {deleted:false,message:live.problem};
  // Stories and posts on another account aren't in the list, so absence before a delete proves nothing.
  if(!live.id)return {deleted:false,message:"Instagram doesn't list this post."};
  let problem="Meta did not answer.";
  try{
    const response=await (io.fetcher??fetch)(new URL(`${META_GRAPH_URL}/${live.id}`),{method:"DELETE",headers:{authorization:`Bearer ${io.token}`},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(DELETE_TIMEOUT_MS)});
    const body=metaObject(await response.json().catch(()=>null));
    if(response.ok&&body.success===true)return {deleted:true};
    if(body.error)return {deleted:false,message:explainMeta(body.error,response.status,io.token)};
  }catch{/* No answer: ask Instagram below. */}
  // Unclear answer: it was listed a moment ago, so if it's gone now, the delete went through.
  const after=await findLive(io,code);
  if(after.ok&&!after.id)return {deleted:true};
  if(!after.ok)problem=`${problem} ${after.problem}`;
  return {deleted:false,message:problem};
}
