import "server-only";
import {SITE_NAME,SITE_URL} from "@/lib/frontier/site";

// Server-only account configuration. Every value comes from the server environment and none is sent to the
// browser except the yes/no flags the pages need. Accounts stay off until ACCOUNTS_ENABLED=1, so the feature
// can ship dark; the rest of the site never depends on it.

export const RP_NAME=SITE_NAME;
export const SESSION_DAYS=90;
export const LOGIN_LINK_MINUTES=15;
export const CHALLENGE_MINUTES=5;
/** A fresh passkey or email confirmation is needed this recently to delete an account. */
export const CONFIRM_MINUTES=10;
/** Accounts with no password that never keep a preference are deleted after this many days. */
export const UNUSED_ACCOUNT_DAYS=30;

const isDevelopment=()=>process.env.NODE_ENV==="development";

export function accountsEnabled():boolean{
  return process.env.ACCOUNTS_ENABLED==="1"&&Boolean(process.env.DATABASE_URL)&&Boolean(process.env.ACCOUNT_RATE_KEY);
}

/** The key for rate-limit hashes of client addresses. */
export function rateKey():string{
  const key=process.env.ACCOUNT_RATE_KEY;
  if(!key)throw new Error("ACCOUNT_RATE_KEY is not configured");
  return key;
}

/** The key that turns an email address into the only form we store. Null switches email sign-in off. */
export function emailKey():string|null{
  return process.env.EMAIL_HASH_KEY||null;
}

/** Email-and-password accounts need only the email hash key: no email is sent to create one or sign in. */
export function passwordSignInEnabled():boolean{
  return accountsEnabled()&&Boolean(emailKey());
}

export function resendConfigured():boolean{
  return Boolean(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM);
}

/** Email sign-in needs the hash key and Resend; in local development the link is printed to the server log. */
export function emailSignInEnabled():boolean{
  return accountsEnabled()&&Boolean(emailKey())&&(resendConfigured()||isDevelopment());
}

/** Daily ceiling on sign-in emails, kept below the email provider's free allowance. */
export function emailDailyCap():number{
  const value=Number(process.env.EMAIL_DAILY_CAP??"90");
  return Number.isInteger(value)&&value>0?value:90;
}

/**
 * The origin and relying-party id passkeys are bound to. Production uses AUTH_ORIGIN (default: the site URL).
 * Local development also accepts the browser's own origin, so any localhost port works.
 */
function siteAuthOrigin(request?:Request):string{
  const configured=process.env.AUTH_ORIGIN?.replace(/\/$/,"");
  if(configured)return configured;
  if(isDevelopment()&&request){
    const origin=request.headers.get("origin");
    if(origin)return origin;
  }
  return SITE_URL;
}

/**
 * Requests from the social review host (SOCIAL_HOST, e.g. social.frontierdrift.org) are answered for that origin, so
 * sign-in links and passkeys work there too. Only when SOCIAL_HOST is set, and only for an https origin on it.
 */
export function authOrigin(request?:Request):string{
  const socialHost=process.env.SOCIAL_HOST;
  if(socialHost&&request?.headers.get("origin")===`https://${socialHost}`)return `https://${socialHost}`;
  return siteAuthOrigin(request);
}

/**
 * Passkeys stay bound to the site's own host (frontierdrift.org) whichever origin asks, so one passkey signs in on
 * the site and on its subdomains: WebAuthn allows a subdomain origin to use its parent domain as the relying party.
 */
export function relyingPartyId(request?:Request):string{
  return process.env.AUTH_RP_ID||new URL(siteAuthOrigin(request)).hostname;
}

/** Cookies are Secure everywhere except plain-http local development. */
export function secureCookies():boolean{
  return !isDevelopment();
}
