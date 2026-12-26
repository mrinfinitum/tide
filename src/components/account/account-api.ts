// Small browser helpers for the account pages: JSON calls to this site's account API and the passkey steps.
// The browser library only talks to the device's passkey manager; every check happens on the server.

import {browserSupportsWebAuthn,startAuthentication,startRegistration} from "@simplewebauthn/browser";
import type {PreferenceField} from "@/lib/account/fields";

export type Replaced=Partial<Record<PreferenceField,string>>;
export type ApiResult={ok:true;purpose?:string;replaced?:Replaced;message?:string;restored?:string[]}|{ok:false;error:string};

export async function callAccount(path:string,body:unknown={},method="POST"):Promise<ApiResult>{
  try{
    const response=await fetch(`/api/account/${path}`,{method,headers:{"content-type":"application/json"},body:JSON.stringify(body)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)return {ok:false,error:typeof data.error==="string"?data.error:"Something went wrong. Please try again."};
    return {ok:true,...data};
  }catch{
    return {ok:false,error:"The site couldn't be reached. Check your connection and try again."};
  }
}

export const passkeysSupported=()=>typeof window!=="undefined"&&browserSupportsWebAuthn();

/** Runs one passkey ceremony: ask the server for options, let the device answer, send the answer back. */
export async function passkey(purpose:"register"|"sign-in"|"add"|"confirm"):Promise<ApiResult>{
  const start=await callAccount("passkey/options",{purpose});
  if(!start.ok)return start;
  const optionsJSON=(start as unknown as {options:never}).options;
  let response:unknown;
  try{
    response=purpose==="register"||purpose==="add"?await startRegistration({optionsJSON}):await startAuthentication({optionsJSON});
  }catch(error){
    const name=error instanceof Error?error.name:"";
    if(name==="NotAllowedError"||name==="AbortError")return {ok:false,error:"The passkey request was cancelled or timed out."};
    if(name==="InvalidStateError")return {ok:false,error:"This device already has a passkey for this account."};
    return {ok:false,error:error instanceof Error?error.message:"The passkey request failed."};
  }
  return callAccount("passkey/verify",{response});
}
