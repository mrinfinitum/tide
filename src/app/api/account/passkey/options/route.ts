import {z} from "zod";
import {accountsEnabled} from "@/lib/account/config";
import {TOO_MANY,failure,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {passkeyOptions} from "@/lib/account/passkeys";
import {currentSession} from "@/lib/account/session";

export const runtime="nodejs";

const bodySchema=z.object({purpose:z.enum(["register","sign-in","add","confirm"])});

/** POST {purpose}: starts a passkey ceremony (create an account, sign in, add a passkey, or confirm a deletion). */
export async function POST(request:Request){
  if(!accountsEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  if(!parsed.success)return failure(400,"Unknown request.");
  const {purpose}=parsed.data;
  try{
    const limited=purpose==="register"?await limitAddress(request,"register",3600,5):await limitAddress(request,"passkey",3600,60);
    if(!limited)return failure(429,TOO_MANY);
    const session=purpose==="add"||purpose==="confirm"?await currentSession():null;
    const result=await passkeyOptions(request,purpose,session);
    if(!result.ok)return failure(result.status,result.error);
    return reply({options:result.options},200,[result.cookie]);
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was changed.");
  }
}
