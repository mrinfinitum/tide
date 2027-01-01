import {createHash,timingSafeEqual} from "node:crypto";

// The bearer-token check for the social-media session, kept free of Next.js imports so it can be tested.

/** Shortest token accepted. `openssl rand -hex 32` gives 64 characters. */
export const MIN_TOKEN_LENGTH=32;

/**
 * True when an Authorization header carries the expected token. Surrounding whitespace is ignored on both sides: a
 * value pasted into the hosting dashboard often keeps the newline the token file ends with. Digests are compared, so
 * the check takes the same time whatever the length.
 */
export function bearerMatches(expected:string|undefined,authorization:string|null|undefined):boolean{
  const want=expected?.trim();
  const got=authorization?.trim().replace(/^Bearer\s+/i,"").trim();
  if(!want||want.length<MIN_TOKEN_LENGTH||!got)return false;
  const digest=(value:string)=>createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(want),digest(got));
}
