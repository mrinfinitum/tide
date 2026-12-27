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

export function newsletterEnabled():boolean{
  return process.env.NEWSLETTER_ENABLED==="1"&&Boolean(process.env.DATABASE_URL)&&Boolean(newsletterKey())
    &&(resendConfigured()||process.env.NODE_ENV==="development")&&Boolean(process.env.ACCOUNT_RATE_KEY);
}
