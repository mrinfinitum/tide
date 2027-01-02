"use server";
import {cookies} from "next/headers";
import {refresh} from "next/cache";
import {redirect} from "next/navigation";
import {currentAdmin} from "@/lib/account/admin";
import {emailKey} from "@/lib/account/config";
import {xCallbackUrl,xClient} from "@/lib/social/config";
import {X_FLOW_COOKIE,X_FLOW_MINUTES,beginFlow,open,revokeToken,seal} from "@/lib/social/x-auth";
import {syncX} from "@/lib/social/x-live";
import {removeConnection,xConnection} from "@/lib/social/x-store";

// The buttons on the Live on X page. Each checks the owner is signed in, since server actions can be called directly.

export interface XState{ok:boolean;message:string}
const no=(message:string):XState=>({ok:false,message});
const SIGN_IN=no("Sign in as the reviewer first.");

/** Sends the owner to X to sign in. X sends them back to /api/social/x/callback. */
export async function connectX():Promise<XState>{
  const admin=await currentAdmin().catch(()=>null);
  if(!admin)return SIGN_IN;
  const client=xClient(),key=emailKey();
  if(!client||!key)return no("X_CLIENT_ID and X_CLIENT_SECRET are not both set.");
  // Connecting needs somewhere to keep the sign-in, so find out before going to X.
  if(await xConnection().then(()=>false,()=>true))return no("The database tables for X are not there yet.");
  const {url,flow}=beginFlow(client,xCallbackUrl(),admin.accountId);
  (await cookies()).set(X_FLOW_COOKIE,seal(JSON.stringify(flow),key,"x-flow-v1"),{httpOnly:true,secure:process.env.NODE_ENV!=="development",sameSite:"lax",path:"/api/social/x",maxAge:X_FLOW_MINUTES*60});
  redirect(url);
}

export async function disconnectX():Promise<XState>{
  if(!(await currentAdmin().catch(()=>null)))return SIGN_IN;
  const client=xClient(),key=emailKey(),current=await xConnection().catch(()=>null);
  if(!current)return no("X is not connected.");
  const refreshToken=key?open(current.refreshSealed,key):null;
  const ended=Boolean(client&&refreshToken&&await revokeToken(client,refreshToken));
  await removeConnection();
  refresh();
  return {ok:true,message:`Disconnected. Nothing more goes out to X from here.${ended?"":" X didn't confirm that it ended the sign-in, so also remove the app in X's settings, under Connected apps."}`};
}

export async function checkX(_state:XState|null,form:FormData):Promise<XState>{
  if(!(await currentAdmin().catch(()=>null)))return SIGN_IN;
  const full=form.get("full")==="yes",r=await syncX({full}).catch(()=>({ok:false as const,problem:"The posts could not be stored."}));
  if(!r.ok)return no(r.problem);
  refresh();
  const found=r.added?`${r.added} new ${r.added===1?"post":"posts"} found.`:"No new posts.";
  return {ok:true,message:full?`${found} ${r.gone?`${r.gone} no longer on X.`:"Nothing was removed."}`:found};
}
