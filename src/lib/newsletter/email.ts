import "server-only";
import {deliver} from "@/lib/account/email";
import {resendConfigured} from "@/lib/account/config";
import {confirmationEmail} from "./messages";

// Sends the newsletter's confirmation email through the same plain-text Resend sender as the account emails:
// no images, no tracking pixels and no rewritten links. In local development without Resend, the link is
// printed to the server log instead.

export async function sendConfirmationEmail(to:string,link:string):Promise<{ok:true}|{ok:false;error:string}>{
  const {subject,text}=confirmationEmail(link);
  if(!resendConfigured()){
    if(process.env.NODE_ENV==="development"){
      console.info(`[newsletter] confirmation link (development only, not emailed): ${link}`);
      return {ok:true};
    }
    return {ok:false,error:"Email is not configured."};
  }
  return deliver(to,subject,text);
}
