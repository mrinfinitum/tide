import "server-only";
import {headers} from "next/headers";
import {bearerMatches} from "./token";

// Server-only settings for the post-approval app. Every value comes from the hosting environment:
//   SOCIAL_API_TOKEN      bearer token for the social-media session's API calls (long random string)
//   SOCIAL_REVIEW_EMAIL   where "ready for review" emails go (the owner's address)
//   SOCIAL_HOST           the review host, default social.frontierdrift.org
//   SOCIAL_REVIEW_BASE    the review link base, default https://<SOCIAL_HOST> (local: http://localhost:3100/social)
//   META_PUBLISH_TOKEN    key of the "Frontier Drift Publisher" Meta system user, read by src/lib/social/meta.ts
// Sign-in is the site's own (src/lib/account): only ADMIN_EMAILS accounts can review.

export const SOCIAL_HOST=process.env.SOCIAL_HOST||"social.frontierdrift.org";
/** Batch emails a day, kept well under Resend's free 100 a day, which sign-in emails share. */
export const BATCH_EMAILS_PER_DAY=20;

export function socialApiEnabled():boolean{
  return Boolean(process.env.DATABASE_URL&&process.env.SOCIAL_API_TOKEN);
}

/** The Meta key, or null while it is not set. Only for src/lib/social/meta.ts: never return or log it. */
export const metaToken=():string|null=>process.env.META_PUBLISH_TOKEN?.trim()||null;

export function reviewBase():string{
  const configured=process.env.SOCIAL_REVIEW_BASE?.replace(/\/$/,"");
  if(configured)return configured;
  return process.env.NODE_ENV==="development"?"http://localhost:3100/social":`https://${SOCIAL_HOST}`;
}
export const reviewUrl=(batchId:string)=>`${reviewBase()}/review/${batchId}`;

/** True when the bearer token matches SOCIAL_API_TOKEN (see token.ts). */
export function isSocialAgent(request:Request):boolean{
  return bearerMatches(process.env.SOCIAL_API_TOKEN,request.headers.get("authorization"));
}

/**
 * The path of a review page for links on the current host: /review/… on the social host, /social/review/… elsewhere
 * (local development and previews), matching the host rewrites in next.config.ts.
 */
export async function socialHref(path:string):Promise<string>{
  const host=(await headers()).get("x-forwarded-host")??(await headers()).get("host")??"";
  return host.split(":")[0]===SOCIAL_HOST?path:`/social${path==="/"?"":path}`;
}
