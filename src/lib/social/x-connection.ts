import "server-only";
import {emailKey} from "@/lib/account/config";
import {xClient} from "./config";
import {missingScopes,open,renewTokens,seal} from "./x-auth";
import type {Fetch} from "./x-api";
import {claimRenewal,releaseRenewal,saveRenewal,xConnection,type XConnection} from "./x-store";

// The stored X sign-in, ready to use. X's access token lasts 2 hours, so it is renewed when it is close to running out.
// X does not say whether a refresh token can be used twice, so only one request renews at a time, and its new tokens are
// stored before they are used.

const EARLY_MS=10*60_000;
const pause=(ms:number)=>new Promise<void>((done)=>setTimeout(done,ms));
export type XAccess={ok:true;token:string;userId:string}|{ok:false;problem:string};
const no=(problem:string):XAccess=>({ok:false,problem});
const fresh=(c:XConnection)=>Date.parse(c.expiresAt)-Date.now()>EARLY_MS;

/** Whether X can be used from this deployment at all: its settings are there and an account is connected. */
export async function xReady():Promise<boolean>{
  return Boolean(xClient()&&emailKey()&&await xConnection().catch(()=>null));
}

export async function xAccess(io:{fetcher?:Fetch;wait?:(ms:number)=>Promise<void>}={}):Promise<XAccess>{
  const client=xClient(),serverKey=emailKey(),wait=io.wait??pause;
  if(!client||!serverKey)return no("X is not connected on this deployment.");
  const opened=(c:XConnection):XAccess=>{
    const token=open(c.accessSealed,serverKey);
    return token?{ok:true,token,userId:c.userId}:no("The stored X sign-in can't be read. Connect X again.");
  };
  for(let i=0;i<12;i++){
    const current=await xConnection();
    if(!current)return no("X is not connected. Connect it on the Live on X page.");
    const missing=current.scopes?missingScopes(current.scopes):[];
    if(missing.length)return no(`The X sign-in is missing a permission (${missing.join(", ")}). Connect X again.`);
    if(fresh(current))return opened(current);
    const mine=await claimRenewal();
    // Another request is renewing it. Its result shows up in the table.
    if(!mine){await wait(1_500);continue;}
    if(fresh(mine)){await releaseRenewal();return opened(mine);}
    const refresh=open(mine.refreshSealed,serverKey);
    if(!refresh){await releaseRenewal();return no("The stored X sign-in can't be read. Connect X again.");}
    const renewed=await renewTokens(client,refresh,io.fetcher);
    if(!renewed.ok){
      await releaseRenewal();
      return no(renewed.ended?`The X sign-in has ended. Connect X again on the Live on X page. ${renewed.problem}`:`The X sign-in could not be renewed. ${renewed.problem}`);
    }
    const t=renewed.tokens;
    await saveRenewal(mine.refreshSealed,{accessSealed:seal(t.access,serverKey),refreshSealed:seal(t.refresh,serverKey),expiresAt:t.expiresAt});
    return {ok:true,token:t.access,userId:mine.userId};
  }
  return no("The X sign-in is being renewed by another request. Try again in a minute.");
}
