import {accountsEnabled} from "@/lib/account/config";
import {failure} from "@/lib/account/http";
import {currentSession} from "@/lib/account/session";
import {accountSummary,emailHashForAccount,listPasskeys,loadPreferences,totpFor} from "@/lib/account/store";

export const runtime="nodejs";

/** GET: everything the site keeps about the signed-in account, as a JSON download. */
export async function GET(){
  if(!accountsEnabled())return failure(404,"Accounts are not available.");
  try{
    const session=await currentSession();
    if(!session)return failure(401,"Not signed in.");
    const [summary,passkeys,email,{preferences,updatedAt},totp]=await Promise.all([
      accountSummary(session.accountId),listPasskeys(session.accountId),emailHashForAccount(session.accountId),loadPreferences(session.accountId),totpFor(session.accountId),
    ]);
    const body={
      format:"frontier-drift-account-export",version:1,exportedAt:new Date().toISOString(),
      account:{id:session.accountId,...summary},
      email:email?{linked:true,note:"Only a one-way keyed hash of your address is stored, so the address itself can't be exported."}:{linked:false},
      authenticatorApp:totp?{on:true,addedAt:totp.createdAt,note:"The app's secret is stored encrypted and is not exported: anyone holding it could make your codes."}:{on:false},
      passkeys:passkeys.map((key)=>({credentialId:key.credentialId,createdAt:key.createdAt,lastUsedAt:key.lastUsedAt,transports:key.transports})),
      preferences,preferencesUpdatedAt:updatedAt,
    };
    return new Response(JSON.stringify(body,null,2),{headers:{
      "Content-Type":"application/json","Cache-Control":"no-store",
      "Content-Disposition":`attachment; filename="frontier-drift-account-${new Date().toISOString().slice(0,10)}.json"`,
    }});
  }catch{
    return failure(503,"Accounts are unavailable right now.");
  }
}
