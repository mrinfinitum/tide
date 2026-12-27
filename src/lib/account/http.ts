import "server-only";
import {loungeClientAddress} from "@/lib/frontier/lounge";
import {rateKey} from "./config";
import {hitRateLimit} from "./store";
import {addressKey,isSameOrigin} from "./tokens";
import {bareHost,readTurnstileToken,turnstileConfig,verifyTurnstile,type TurnstileAction} from "./turnstile";

// Shared request handling for the account API: same-origin JSON only, small bodies, never cached.

export function reply(body:unknown,status=200,cookies:string[]=[]):Response{
  const headers=new Headers({"Cache-Control":"no-store","Content-Type":"application/json"});
  for(const cookie of cookies)headers.append("Set-Cookie",cookie);
  return new Response(JSON.stringify(body),{status,headers});
}

export const failure=(status:number,error:string,cookies:string[]=[])=>reply({error},status,cookies);

/** Refuses cross-site and non-JSON requests, and reads a JSON body of at most `maxBytes`. */
export async function readJsonRequest(request:Request,maxBytes=4096):Promise<{ok:true;body:unknown}|{ok:false;response:Response}>{
  const host=request.headers.get("x-forwarded-host")??request.headers.get("host");
  if(!isSameOrigin(request.headers.get("origin"),host))return {ok:false,response:failure(403,"This request must come from this site.")};
  if(!request.headers.get("content-type")?.toLowerCase().includes("application/json"))return {ok:false,response:failure(415,"Send JSON.")};
  const text=await request.text().catch(()=>"");
  if(new TextEncoder().encode(text).length>maxBytes)return {ok:false,response:failure(413,"The request is too large.")};
  try{ return {ok:true,body:text?JSON.parse(text):{}}; }
  catch{ return {ok:false,response:failure(400,"The request is not valid JSON.")}; }
}

/** Applies a limit to this client address (hashed with a daily-changing key; the address is never stored). */
export async function limitAddress(request:Request,action:string,windowSeconds:number,max:number):Promise<boolean>{
  const key=addressKey(loungeClientAddress(request.headers),rateKey(),Date.now());
  return hitRateLimit(`${action}:${key}`,windowSeconds,max);
}

export const TOO_MANY="Too many attempts. Please wait a while and try again.";

/**
 * The Turnstile bot check for a form (src/lib/account/turnstile.ts). Returns a reply to send when the check fails,
 * or null to carry on. Off, and always null, until both Turnstile keys are set.
 */
export async function humanCheck(request:Request,body:unknown,action:TurnstileAction):Promise<Response|null>{
  const config=turnstileConfig();
  if(!config)return null;
  const token=readTurnstileToken(body);
  if(!token)return failure(400,"Please wait for the check that you're not a bot to finish, then try again.");
  const outcome=await verifyTurnstile({
    token,secret:config.secret,action,
    remoteIp:loungeClientAddress(request.headers),
    hostname:bareHost(request.headers.get("x-forwarded-host")??request.headers.get("host")),
    strict:process.env.NODE_ENV==="production",
  });
  if(outcome==="fail")return failure(403,"We couldn't confirm you're not a bot. Please try again.");
  if(outcome==="unavailable")console.warn("[account] Turnstile could not verify a token; allowed without the check");
  return null;
}
