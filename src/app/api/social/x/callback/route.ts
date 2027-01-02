import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {currentAdmin} from "@/lib/account/admin";
import {emailKey} from "@/lib/account/config";
import {reviewBase,xCallbackUrl,xClient} from "@/lib/social/config";
import {X_USERNAME,asText,xCall} from "@/lib/social/x-api";
import {X_FLOW_COOKIE,exchangeCode,missingScopes,readFlow,revokeToken,seal} from "@/lib/social/x-auth";
import {saveConnection} from "@/lib/social/x-store";

export const dynamic="force-dynamic";
export const maxDuration=60;

/** Words the Live on X page shows for how a sign-in ended. Codes, so nothing from the address is shown. */
type Result="connected"|"declined"|"expired"|"refused"|"wrong-account"|"permissions"|"not-saved";

/** Where X sends the owner after signing in. Only the owner who started the sign-in, in the same browser, can finish it. */
export async function GET(request:Request){
  const back=(result:Result)=>{
    const response=NextResponse.redirect(`${reviewBase()}/x?result=${result}`,303);
    response.cookies.set(X_FLOW_COOKIE,"",{path:"/api/social/x",maxAge:0});
    response.headers.set("Cache-Control","no-store");
    response.headers.set("Referrer-Policy","no-referrer");
    return response;
  };
  const params=new URL(request.url).searchParams,admin=await currentAdmin().catch(()=>null),client=xClient(),key=emailKey();
  if(!admin||!client||!key)return back("expired");
  const flow=readFlow((await cookies()).get(X_FLOW_COOKIE)?.value,key,params.get("state"),admin.accountId);
  if(!flow)return back("expired");
  const code=params.get("code");
  if(params.has("error")||!code)return back("declined");
  const got=await exchangeCode(client,code,flow.verifier,xCallbackUrl());
  if(!got.ok){console.error("[x-callback] sign-in refused:",got.problem);return back("refused");}
  const {tokens}=got;
  const drop=async(result:Result)=>{await revokeToken(client,tokens.refresh);return back(result);};
  if(tokens.scopes&&missingScopes(tokens.scopes).length)return drop("permissions");
  const me=await xCall({token:tokens.access},"GET","users/me"),userId=me.ok?asText(me.data.id):null,username=me.ok?asText(me.data.username):null;
  if(!me.ok)console.error("[x-callback] account could not be read:",me.problem);
  if(!userId||!username)return drop("refused");
  // Never connect a personal or other account by mistake: everything here posts as Frontier Drift.
  if(username.toLowerCase()!==X_USERNAME)return drop("wrong-account");
  try{
    await saveConnection({userId,username,accessSealed:seal(tokens.access,key),refreshSealed:seal(tokens.refresh,key),expiresAt:tokens.expiresAt,scopes:tokens.scopes,connectedBy:admin.accountId});
  }catch(error){
    console.error("[x-callback] sign-in could not be saved",error instanceof Error?error.message:error);
    return drop("not-saved");
  }
  return back("connected");
}
