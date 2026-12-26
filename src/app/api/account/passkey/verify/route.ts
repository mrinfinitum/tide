import {z} from "zod";
import {accountsEnabled} from "@/lib/account/config";
import {TOO_MANY,failure,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {verifyPasskey} from "@/lib/account/passkeys";
import {currentSession} from "@/lib/account/session";
import {completeSignIn} from "@/lib/account/sign-in";

export const runtime="nodejs";

const bodySchema=z.object({response:z.record(z.string(),z.unknown())});

/** POST {response}: finishes the passkey ceremony this browser started. */
export async function POST(request:Request){
  if(!accountsEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request,16_384);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  if(!parsed.success)return failure(400,"The passkey response was not readable.");
  try{
    if(!await limitAddress(request,"passkey-verify",3600,60))return failure(429,TOO_MANY);
    const session=await currentSession();
    const result=await verifyPasskey(request,parsed.data.response,session);
    if(!result.ok)return failure(result.status,result.error,[result.clear]);
    if(!("accountId" in result))return reply({ok:true,purpose:result.purpose},200,[result.clear]);
    const signedIn=await completeSignIn(result.accountId,session);
    return reply({ok:true,purpose:result.purpose,replaced:signedIn.replaced},200,[result.clear,...signedIn.cookies]);
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was changed.");
  }
}
