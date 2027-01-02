import {createCipheriv,createDecipheriv,createHash,hkdfSync,randomBytes,timingSafeEqual} from "node:crypto";
import {X_API_URL,asObject,asText,explainX,type Fetch} from "./x-api";

// Signing in to X: OAuth 2.0 with PKCE, as a confidential client (docs.x.com, "OAuth 2.0 Authorization Code Flow with
// PKCE"). X turned off its older permanent keys for new apps, so the app holds a short-lived access token (2 hours) and a
// refresh token that renews it. Both are stored sealed. No database access here: callers store what these return.

/** media: uploads. offline.access: the refresh token, without which posting would stop after 2 hours. */
export const X_SCOPES=["tweet.read","tweet.write","users.read","media","offline.access"] as const;
export const X_FLOW_COOKIE="fd_x_flow";
export const X_FLOW_MINUTES=10;

export interface XClient{id:string;secret:string}
export interface XTokens{access:string;refresh:string;expiresAt:string;scopes:string}
export interface XFlow{state:string;verifier:string;accountId:string;expires:number}

type Purpose="x-token-v1"|"x-flow-v1";
const key=(serverKey:string,purpose:Purpose)=>{
  if(!serverKey)throw new Error("A server key is required to protect the X sign-in.");
  return Buffer.from(hkdfSync("sha256",serverKey,"frontier-drift",purpose,32));
};

/** AES-256-GCM, in the same "v1.iv.tag.sealed" form as the newsletter's and the authenticator's secrets. */
export function seal(value:string,serverKey:string,purpose:Purpose="x-token-v1"):string{
  const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key(serverKey,purpose),iv);
  const sealed=Buffer.concat([cipher.update(value,"utf8"),cipher.final()]);
  return ["v1",iv.toString("base64url"),cipher.getAuthTag().toString("base64url"),sealed.toString("base64url")].join(".");
}
export function open(stored:string,serverKey:string,purpose:Purpose="x-token-v1"):string|null{
  const [version,iv,tag,sealed,extra]=stored.split(".");
  if(version!=="v1"||!iv||!tag||!sealed||extra!==undefined)return null;
  try{
    const decipher=createDecipheriv("aes-256-gcm",key(serverKey,purpose),Buffer.from(iv,"base64url"),{authTagLength:16});
    decipher.setAuthTag(Buffer.from(tag,"base64url"));
    return Buffer.concat([decipher.update(Buffer.from(sealed,"base64url")),decipher.final()]).toString("utf8");
  }catch{
    return null;
  }
}

/** Starts a sign-in: where to send the owner, and what the callback needs to know, for a sealed cookie. */
export function beginFlow(client:XClient,callback:string,accountId:string,now=Date.now()):{url:string;flow:XFlow}{
  const flow:XFlow={state:randomBytes(24).toString("base64url"),verifier:randomBytes(48).toString("base64url"),accountId,expires:now+X_FLOW_MINUTES*60_000};
  const url=new URL("https://x.com/i/oauth2/authorize");
  for(const [k,v] of Object.entries({response_type:"code",client_id:client.id,redirect_uri:callback,scope:X_SCOPES.join(" "),state:flow.state,
    code_challenge:createHash("sha256").update(flow.verifier).digest("base64url"),code_challenge_method:"S256"}))url.searchParams.set(k,v);
  // X's own examples write the spaces between permissions as %20, not +.
  return {url:url.href.replace(/\+/g,"%20"),flow};
}

/** The sign-in the cookie describes, if it is this account's, still fresh, and X sent its state back. */
export function readFlow(cookie:string|undefined,serverKey:string,state:string|null,accountId:string,now=Date.now()):XFlow|null{
  const opened=cookie?open(cookie,serverKey,"x-flow-v1"):null;
  if(!opened||!state)return null;
  const flow=JSON.parse(opened) as XFlow,a=Buffer.from(flow.state),b=Buffer.from(state);
  return a.length===b.length&&timingSafeEqual(a,b)&&flow.accountId===accountId&&flow.expires>now?flow:null;
}

const basic=(c:XClient)=>`Basic ${Buffer.from(`${c.id}:${c.secret}`).toString("base64")}`;
const post=(client:XClient,path:string,fields:Record<string,string>,fetcher:Fetch)=>fetcher(new URL(`${X_API_URL}/oauth2/${path}`),{method:"POST",cache:"no-store",redirect:"error",
  signal:AbortSignal.timeout(15_000),headers:{authorization:basic(client)},body:new URLSearchParams(fields)});

/** ended: X said the sign-in is over, so only the owner can connect it again. */
export type TokenResult={ok:true;tokens:XTokens}|{ok:false;problem:string;ended:boolean};
async function tokens(client:XClient,fields:Record<string,string>,fetcher:Fetch,oldRefresh:string|null):Promise<TokenResult>{
  try{
    const response=await post(client,"token",fields,fetcher),body=asObject(await response.json().catch(()=>null));
    const access=asText(body.access_token),refresh=asText(body.refresh_token)??oldRefresh;
    if(!response.ok||!access)return {ok:false,ended:response.status===400||response.status===401,problem:explainX(body,response.status,client.secret)};
    if(!refresh)return {ok:false,ended:true,problem:"X gave no lasting sign-in, so posting would stop after 2 hours."};
    const seconds=typeof body.expires_in==="number"&&body.expires_in>0?body.expires_in:7200;
    return {ok:true,tokens:{access,refresh,expiresAt:new Date(Date.now()+seconds*1000).toISOString(),scopes:asText(body.scope)??""}};
  }catch{
    return {ok:false,ended:false,problem:"X did not answer."};
  }
}
export const exchangeCode=(client:XClient,code:string,verifier:string,callback:string,fetcher:Fetch=fetch)=>
  tokens(client,{grant_type:"authorization_code",code,redirect_uri:callback,code_verifier:verifier},fetcher,null);
export const renewTokens=(client:XClient,refresh:string,fetcher:Fetch=fetch)=>tokens(client,{grant_type:"refresh_token",refresh_token:refresh},fetcher,refresh);
/** Ends the sign-in at X. Returns false when X did not confirm it. */
export async function revokeToken(client:XClient,token:string,fetcher:Fetch=fetch):Promise<boolean>{
  return post(client,"revoke",{token},fetcher).then((r)=>r.ok,()=>false);
}
export const missingScopes=(scopes:string)=>X_SCOPES.filter((s)=>!scopes.split(/\s+/).includes(s)&&!(s==="media"&&/\bmedia\.write\b/.test(scopes)));
