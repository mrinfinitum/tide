import "server-only";
import {SITE_NAME} from "@/lib/frontier/site";
import {LOGIN_LINK_MINUTES,resendConfigured} from "./config";
import type {LinkPurpose} from "./store";

// Sends the emailed sign-in and confirmation links through Resend's HTTP API. Plain text only: no images, no
// tracking pixels and no rewritten links. The address is used for this one message and never stored.

type EmailedLink=Extract<LinkPurpose,"sign-in"|"link"|"confirm">;

const COPY:Record<EmailedLink,{subject:string;lead:string}>={
  "sign-in":{subject:`Your ${SITE_NAME} sign-in link`,lead:`Use this link to sign in to ${SITE_NAME}. If you forgot your password, you can choose a new one on your account page once you're in. If you have no account yet, the link creates one.`},
  link:{subject:`Confirm your email for ${SITE_NAME}`,lead:`Use this link to add this email address to your ${SITE_NAME} account, so you can sign in with it.`},
  confirm:{subject:`Confirm deleting your ${SITE_NAME} account`,lead:`Use this link to confirm that you want to delete your ${SITE_NAME} account.`},
};

export function signInEmail(purpose:EmailedLink,link:string):{subject:string;text:string}{
  const {subject,lead}=COPY[purpose];
  const text=[
    lead,"",link,"",
    `The link works once and expires in ${LOGIN_LINK_MINUTES} minutes. Open it in the browser where you asked for it.`,
    "If you didn't ask for this, you can ignore this email: nothing happens unless the link is used.","",
    `${SITE_NAME} is a non-commercial public reference. We don't keep your email address; we store only a one-way hash of it.`,
  ].join("\n");
  return {subject,text};
}

export async function sendSignInEmail(to:string,purpose:EmailedLink,link:string):Promise<{ok:true}|{ok:false;error:string}>{
  const {subject,text}=signInEmail(purpose,link);
  if(!resendConfigured()){
    if(process.env.NODE_ENV==="development"){
      console.info(`[account] ${purpose} link (development only, not emailed): ${link}`);
      return {ok:true};
    }
    return {ok:false,error:"Email sign-in is not configured."};
  }
  return deliver(to,subject,text);
}

/** What a newsletter issue adds to a plain email: an HTML version, mail headers, and a key that makes Resend drop a
 *  repeat of the same message (kept by Resend for 24 hours). */
export interface DeliverOptions{html?:string;headers?:Record<string,string>;idempotencyKey?:string}
/** status is Resend's answer when it refused the message. Absent when there was no answer at all (a timeout), so the
 *  message may or may not have gone out. */
export type DeliverResult={ok:true}|{ok:false;error:string;status?:number};

/** Sends one email through Resend, plain text unless options add HTML. Shared with the newsletter. */
export async function deliver(to:string,subject:string,text:string,options:DeliverOptions={}):Promise<DeliverResult>{
  try{
    const response=await fetch("https://api.resend.com/emails",{
      method:"POST",
      headers:{authorization:`Bearer ${process.env.RESEND_API_KEY}`,"content-type":"application/json",...(options.idempotencyKey?{"idempotency-key":options.idempotencyKey}:{})},
      body:JSON.stringify({from:process.env.EMAIL_FROM,to:[to],subject,text,...(options.html?{html:options.html}:{}),...(options.headers?{headers:options.headers}:{})}),
      signal:AbortSignal.timeout(10_000),
      cache:"no-store",
    });
    if(!response.ok)return {ok:false,error:`Resend answered ${response.status}`,status:response.status};
    return {ok:true};
  }catch(error){
    return {ok:false,error:error instanceof Error?error.message:"Email delivery failed"};
  }
}

/** The sign-up code email: the code is in the subject too, so it can be read from a notification. */
export function codeEmail(code:string,purpose:"sign-up"|"sign-in"="sign-up"):{subject:string;text:string}{
  return {
    subject:`${code} is your ${SITE_NAME} code`,
    text:[
      purpose==="sign-up"?`Enter this code to finish creating your ${SITE_NAME} account:`:`Enter this code to finish signing in to ${SITE_NAME}:`,"",code,"",
      `It works once and expires in ${LOGIN_LINK_MINUTES} minutes.`,
      purpose==="sign-up"?"If you didn't ask for this, you can ignore this email: no account is created unless the code is entered."
        :"Someone entered your password to get this code. If it wasn't you, don't share the code, and change your password.","",
      `${SITE_NAME} is a non-commercial public reference. We don't keep your email address; we store only a one-way hash of it.`,
    ].join("\n"),
  };
}

export async function sendCodeEmail(to:string,code:string,purpose:"sign-up"|"sign-in"="sign-up"):Promise<{ok:true}|{ok:false;error:string}>{
  const {subject,text}=codeEmail(code,purpose);
  if(!resendConfigured()){
    if(process.env.NODE_ENV==="development"){
      console.info(`[account] ${purpose} code (development only, not emailed): ${code}`);
      return {ok:true};
    }
    return {ok:false,error:"Email is not configured."};
  }
  return deliver(to,subject,text);
}
