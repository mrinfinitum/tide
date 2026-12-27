import {z} from "zod";
import {failure,readJsonRequest,reply} from "@/lib/account/http";
import {sha256Hex} from "@/lib/account/tokens";
import {newsletterEnabled} from "@/lib/newsletter/config";
import {confirmSignup} from "@/lib/newsletter/store";

export const runtime="nodejs";

const bodySchema=z.object({token:z.string().min(20).max(200)});

/**
 * POST {token}: confirms the sign-up the emailed link belongs to. The confirmation page sends it only when its
 * button is pressed, so a mail scanner that opens the link can't subscribe anyone.
 */
export async function POST(request:Request){
  if(!newsletterEnabled())return failure(404,"The newsletter isn't open yet.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  if(!parsed.success)return failure(400,"This link isn't complete. Open it again from the email.");
  try{
    if(!await confirmSignup(sha256Hex(parsed.data.token)))return failure(410,"This link has expired or was already used. Sign up again from the box at the bottom of any page.");
    return reply({ok:true,message:"You're subscribed. Every newsletter has a one-click unsubscribe link."});
  }catch{
    return failure(503,"The newsletter is unavailable right now. Please try the link again later.");
  }
}
