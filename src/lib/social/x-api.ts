import "server-only";

// Calls to X's API (v2) for the one account the owner connected. The token goes in a header, never in an address, and is
// removed from any error text. Nothing here stores anything or decides what to post.
//
// Docs (read 2 Jan 2027): docs.x.com/x-api/posts/create-post, /x-api/media/introduction, /x-api/users/get-posts,
// /x-api/getting-started/pricing. Prices then: a post $0.015, a post with a link $0.20, alt text $0.005 per picture,
// reading one of our own posts $0.001 and each picture or video read with it $0.005.

export const X_API_URL="https://api.x.com/2";
/** The only account this app may be connected to. */
export const X_USERNAME="frontier_drift";
const TIMEOUT_MS=30_000;

export type Fetch=typeof fetch;
export type Json=Record<string,unknown>;
export const asObject=(v:unknown):Json=>v&&typeof v==="object"&&!Array.isArray(v)?v as Json:{};
export const asText=(v:unknown):string|null=>typeof v==="string"&&v?v:null;
export const asRows=(v:unknown):Json[]=>Array.isArray(v)?v.map(asObject):[];

/** refused: X answered with a clear no, so nothing was done. Otherwise (no answer, a 5xx, or a clash) it is not known. */
export type XResult={ok:true;data:Json;body:Json}|{ok:false;problem:string;status:number|null;refused:boolean};

/** What an X error means, in plain words, followed by X's own message with the token taken out. */
export function explainX(raw:unknown,status:number,token:string):string{
  const body=asObject(raw),first=asRows(body.errors)[0]??{};
  const detail=asText(body.detail)??asText(first.detail)??asText(first.message)??asText(body.error_description)??asText(body.title)??asText(body.message)??`HTTP ${status}`;
  const type=`${asText(body.type)??""} ${asText(body.title)??""}`;
  const meaning=status===401?"The X sign-in was not accepted. Connect X again."
    :status===402||/credits|spend-cap/i.test(type)?"The X account is out of credit, or reached its spending cap."
    :status===429?"X's request limit was reached. Try again later."
    :status===403?"X did not allow this."
    :status>=500?"X had a problem of its own."
    :"X refused the request.";
  return `${meaning} X says: ${(token?detail.split(token).join("[token]"):detail).slice(0,400)}`;
}

export async function xCall(io:{token:string;fetcher?:Fetch},method:"GET"|"POST",path:string,send:{query?:Record<string,string>;json?:unknown;form?:FormData;headers?:Record<string,string>}={}):Promise<XResult>{
  const url=new URL(`${X_API_URL}/${path}`);
  for(const [k,v] of Object.entries(send.query??{}))url.searchParams.set(k,v);
  try{
    const response=await (io.fetcher??fetch)(url,{method,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(TIMEOUT_MS),
      headers:{authorization:`Bearer ${io.token}`,...(send.json===undefined?{}:{"content-type":"application/json"}),...send.headers},
      body:send.form??(send.json===undefined?undefined:JSON.stringify(send.json))});
    const body=asObject(await response.json().catch(()=>null));
    if(response.ok)return {ok:true,data:asObject(body.data),body};
    return {ok:false,status:response.status,refused:response.status>=400&&response.status<500&&response.status!==408&&response.status!==409,problem:explainX(body,response.status,io.token)};
  }catch{
    return {ok:false,status:null,refused:false,problem:"X did not answer."};
  }
}
