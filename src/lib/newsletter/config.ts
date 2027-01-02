import "server-only";
import {resendConfigured} from "@/lib/account/config";

// Server-only newsletter settings. The list ships dark: it is on only when NEWSLETTER_ENABLED=1 and the database,
// the server key and the email sender are all configured. Off, the footer shows no sign-up box and the API answers
// 404, so nobody can leave an address that would never get a reply.

/** How long the emailed confirmation link works. */
export const CONFIRM_HOURS=48;
/** Unconfirmed sign-ups are deleted this many days after their link expires. */
export const PENDING_KEEP_DAYS=7;

export function newsletterKey():string|null{
  return process.env.EMAIL_HASH_KEY||null;
}

/** Issues sent per day, kept under Resend's free 100 a day, which sign-in and review emails share. A longer list is
 *  sent over several mornings. */
export function issueDailyCap():number{
  const value=Number(process.env.NEWSLETTER_DAILY_CAP??"60");
  return Number.isInteger(value)&&value>0?value:60;
}

/** The mailing address printed at the foot of every issue (CAN-SPAM). Set in the hosting environment, never in code. */
export const postalAddress=():string|null=>process.env.NEWSLETTER_POSTAL_ADDRESS?.trim()||null;

/** What still stops an approved issue from being sent, in words for the owner. Empty means sending is on. */
export function sendingBlockers():string[]{
  return [
    ...(newsletterEnabled()?[]:["The newsletter is switched off (NEWSLETTER_ENABLED is not 1, or a key it needs is missing)."]),
    ...(resendConfigured()?[]:["Email sending is not set up (RESEND_API_KEY and EMAIL_FROM)."]),
    ...(postalAddress()?[]:["No mailing address is set for the foot of each issue (NEWSLETTER_POSTAL_ADDRESS)."]),
  ];
}

export function newsletterEnabled():boolean{
  return process.env.NEWSLETTER_ENABLED==="1"&&Boolean(process.env.DATABASE_URL)&&Boolean(newsletterKey())
    &&(resendConfigured()||process.env.NODE_ENV==="development")&&Boolean(process.env.ACCOUNT_RATE_KEY);
}
