import {randomUUID} from "node:crypto";
import {z} from "zod";
import {authOrigin,emailDailyCap} from "@/lib/account/config";
import {TOO_MANY,failure,humanCheck,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {hitRateLimit} from "@/lib/account/store";
import {newToken,normalizeEmail,sha256Hex} from "@/lib/account/tokens";
import {newsletterEnabled,newsletterKey} from "@/lib/newsletter/config";
import {sealEmail,subscriberHash} from "@/lib/newsletter/crypto";
import {sendConfirmationEmail} from "@/lib/newsletter/email";
import {CONSENT_TEXT,SIGNUP_REPLY} from "@/lib/newsletter/messages";
import {recordSignup} from "@/lib/newsletter/store";

export const runtime="nodejs";

// website is a honeypot: hidden from people, often filled in by bots. A filled one gets the normal reply and
// nothing is stored or sent.
const bodySchema=z.object({email:z.string().max(320),website:z.string().max(200).optional(),source:z.enum(["footer"]).default("footer")});

/**
 * POST {email}: records a pending sign-up and emails a single-use confirmation link. Nobody is added until the
 * link is used. The reply is the same whether the address is new, pending or already confirmed.
 */
export async function POST(request:Request){
  if(!newsletterEnabled())return failure(404,"The newsletter isn't open for sign-ups yet.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  const email=parsed.success?normalizeEmail(parsed.data.email):null;
  if(!parsed.success||!email)return failure(400,"Enter a valid email address.");
  if(parsed.data.website)return reply({ok:true,message:SIGNUP_REPLY});
  const bot=await humanCheck(request,read.body,"newsletter");
  if(bot)return bot;
  try{
    const key=newsletterKey()!;
    const hash=subscriberHash(email,key);
    if(!await limitAddress(request,"newsletter",3600,5)||!await hitRateLimit(`newsletter:${hash}`,86_400,3))return failure(429,TOO_MANY);
    const token=newToken();
    const outcome=await recordSignup({id:randomUUID(),emailHash:hash,emailSealed:sealEmail(email,key),source:parsed.data.source,consentText:CONSENT_TEXT,confirmTokenHash:sha256Hex(token)});
    if(outcome==="already-confirmed")return reply({ok:true,message:SIGNUP_REPLY});
    // Shares the site's daily email ceiling with sign-in emails, kept under the email provider's free allowance.
    if(!await hitRateLimit("email:daily",86_400,emailDailyCap()))return failure(429,"The site has sent all its emails for today. Please try again tomorrow.");
    // The token travels in the fragment, so it never reaches server logs or page analytics.
    const sent=await sendConfirmationEmail(email,`${authOrigin(request)}/newsletter/confirm#t=${token}`);
    if(!sent.ok)return failure(502,"We couldn't send the confirmation email just now. Please try again later.");
    return reply({ok:true,message:SIGNUP_REPLY});
  }catch{
    return failure(503,"The newsletter is unavailable right now. Nothing was saved.");
  }
}
