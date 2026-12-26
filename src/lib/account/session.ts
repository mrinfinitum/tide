import "server-only";
import {cookies} from "next/headers";
import {SESSION_DAYS,secureCookies} from "./config";
import {PREFERENCE_COOKIES,type PreferenceField} from "./preferences";
import {deleteSession,findSession,insertSession,touchAccount,type SessionRow} from "./store";
import {newToken,sha256Hex} from "./tokens";

// Session cookies. The session token is httpOnly (page scripts, including analytics, cannot read it) and only
// its SHA-256 is stored. A separate "fd-account=1" hint holds no secret: it only tells the page to show
// "Your account" and to send preference changes to the account, without a database lookup on every page.

export const SESSION_COOKIE_SECURE="__Host-fd-session";
export const SESSION_COOKIE_LOCAL="fd-session";
export const HINT_COOKIE="fd-account";
export const CHALLENGE_COOKIE="fd-challenge";
const YEAR=31_536_000;

export const sessionCookieName=()=>secureCookies()?SESSION_COOKIE_SECURE:SESSION_COOKIE_LOCAL;

/**
 * One Set-Cookie header, written by hand so preference cookies keep exactly the raw format the browser-side
 * code writes and reads (Next's cookie helper would percent-encode the commas and colons).
 */
export function setCookie(name:string,value:string,{maxAge,httpOnly=false,path="/"}:{maxAge:number;httpOnly?:boolean;path?:string}):string{
  return [`${name}=${value}`,`Path=${path}`,`Max-Age=${maxAge}`,"SameSite=Lax",...(httpOnly?["HttpOnly"]:[]),...(secureCookies()?["Secure"]:[])].join("; ");
}

export const clearCookie=(name:string,path="/",httpOnly=false)=>setCookie(name,"",{maxAge:0,path,httpOnly});

/** Cookies that write (or with null, remove) preferences in this browser. */
export function preferenceCookies(values:Partial<Record<PreferenceField,string|null>>):string[]{
  return Object.entries(values).map(([field,value])=>{
    const name=PREFERENCE_COOKIES[field as PreferenceField];
    return value===null||value===undefined?clearCookie(name):setCookie(name,value,{maxAge:YEAR});
  });
}

export type CurrentSession=SessionRow&{tokenHash:string};

/** The signed-in account for this request, or null. One indexed lookup; only account pages and APIs call it. */
export async function currentSession():Promise<CurrentSession|null>{
  const token=(await cookies()).get(sessionCookieName())?.value;
  if(!token||token.length>100)return null;
  const tokenHash=sha256Hex(token);
  const row=await findSession(tokenHash);
  return row?{...row,tokenHash}:null;
}

/** Starts a session and returns the cookies that carry it. */
export async function startSession(accountId:string):Promise<string[]>{
  const token=newToken();
  await insertSession(sha256Hex(token),accountId);
  await touchAccount(accountId);
  const maxAge=SESSION_DAYS*86_400;
  return [setCookie(sessionCookieName(),token,{maxAge,httpOnly:true}),setCookie(HINT_COOKIE,"1",{maxAge})];
}

/** Ends this browser's session (if any) and returns the cookies that clear it. */
export async function endSession(current:CurrentSession|null):Promise<string[]>{
  if(current)await deleteSession(current.tokenHash);
  return signedOutCookies();
}

export const signedOutCookies=()=>[clearCookie(sessionCookieName(),"/",true),clearCookie(HINT_COOKIE)];
