import {z} from "zod";
import {accountsEnabled} from "@/lib/account/config";
import {failure,readJsonRequest,reply} from "@/lib/account/http";
import {PREFERENCE_FIELDS} from "@/lib/account/preferences";
import {currentSession,endSession,preferenceCookies} from "@/lib/account/session";

export const runtime="nodejs";

const bodySchema=z.object({clearBrowser:z.boolean().default(false)});

/** POST {clearBrowser}: signs this browser out; optionally also removes its preference cookies. */
export async function POST(request:Request){
  if(!accountsEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  const clearBrowser=parsed.success&&parsed.data.clearBrowser;
  const cleared=clearBrowser?preferenceCookies(Object.fromEntries(PREFERENCE_FIELDS.map((field)=>[field,null]))):[];
  try{
    const cookies=await endSession(await currentSession());
    return reply({ok:true},200,[...cookies,...cleared]);
  }catch{
    return failure(503,"Accounts are unavailable right now.");
  }
}
