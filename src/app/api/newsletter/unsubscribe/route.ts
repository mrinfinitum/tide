import {newsletterKey} from "@/lib/newsletter/config";
import {readUnsubscribeToken} from "@/lib/newsletter/crypto";
import {unsubscribe} from "@/lib/newsletter/store";

export const runtime="nodejs";

const answer=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"Cache-Control":"no-store","Content-Type":"application/json"}});

/**
 * POST ?t=<token>: unsubscribes. This is also the one-click unsubscribe address in every newsletter's
 * List-Unsubscribe header (RFC 8058), so it accepts the mail provider's cross-site form post with no other
 * check: the signed token is the only authority it needs. It works even with sign-ups closed, so nobody is
 * ever stuck on the list. Repeating it is harmless.
 */
export async function POST(request:Request){
  const key=newsletterKey();
  if(!key)return answer(503,{error:"The newsletter is unavailable right now."});
  const url=new URL(request.url);
  let token:unknown=url.searchParams.get("t");
  if(!token&&request.headers.get("content-type")?.includes("application/json")){
    token=await request.json().then((body:{token?:unknown})=>body?.token).catch(()=>null);
  }
  const id=readUnsubscribeToken(token,key);
  if(!id)return answer(400,{error:"This unsubscribe link isn't complete. Open it again from the email."});
  try{
    await unsubscribe(id);
    // Unknown ids get the same answer: the address is not on the list either way.
    return answer(200,{ok:true,message:"You're unsubscribed. We've deleted your address and won't email you again."});
  }catch{
    return answer(503,{error:"We couldn't unsubscribe you just now. Please try the link again later."});
  }
}
