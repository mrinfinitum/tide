import "server-only";
import {createHash,timingSafeEqual} from "node:crypto";
import {headers} from "next/headers";

// Server-only settings for the post-approval app. Every value comes from the hosting environment:
//   SOCIAL_API_TOKEN      bearer token for the social-media session's API calls (long random string)
//   SOCIAL_REVIEW_EMAIL   where "ready for review" emails go (the owner's address)
//   SOCIAL_HOST           the review host, default social.frontierdrift.org
//   SOCIAL_REVIEW_BASE    the review link base, default https://<SOCIAL_HOST> (local: http://localhost:3100/social)
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET   the private media bucket
// Sign-in is the site's own (src/lib/account): only ADMIN_EMAILS accounts can review.

export const SOCIAL_HOST=process.env.SOCIAL_HOST||"social.frontierdrift.org";
/** Batch emails a day, kept well under Resend's free 100 a day, which sign-in emails share. */
export const BATCH_EMAILS_PER_DAY=20;

export function socialApiEnabled():boolean{
  return Boolean(process.env.DATABASE_URL&&process.env.SOCIAL_API_TOKEN);
}

export function reviewBase():string{
  const configured=process.env.SOCIAL_REVIEW_BASE?.replace(/\/$/,"");
  if(configured)return configured;
  return process.env.NODE_ENV==="development"?"http://localhost:3100/social":`https://${SOCIAL_HOST}`;
}
export const reviewUrl=(batchId:string)=>`${reviewBase()}/review/${batchId}`;

/** True when the bearer token matches SOCIAL_API_TOKEN. Digests are compared, so the check takes the same time whatever the length. */
export function isSocialAgent(request:Request):boolean{
  const expected=process.env.SOCIAL_API_TOKEN;
  const provided=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"");
  if(!expected||expected.length<32||!provided)return false;
  const digest=(value:string)=>createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(expected),digest(provided));
}

/**
 * The path of a review page for links on the current host: /review/… on the social host, /social/review/… elsewhere
 * (local development and previews), matching the host rewrites in next.config.ts.
 */
export async function socialHref(path:string):Promise<string>{
  const host=(await headers()).get("x-forwarded-host")??(await headers()).get("host")??"";
  return host.split(":")[0]===SOCIAL_HOST?path:`/social${path==="/"?"":path}`;
}
