// Tokens, hashes and email handling for accounts. Pure Node crypto, no I/O, so it is unit-tested.
// Only hashes of tokens are stored; an email address is stored only as a keyed hash.

import {createHash,createHmac,randomBytes,timingSafeEqual} from "node:crypto";
import {z} from "zod";

/** A random secret for a cookie or an emailed link (256 bits, URL-safe). */
export function newToken():string{
  return randomBytes(32).toString("base64url");
}

export function sha256Hex(value:string):string{
  return createHash("sha256").update(value).digest("hex");
}

const emailSchema=z.email().max(254);

/** Trims and lower-cases an address, or returns null if it is not a usable email address. */
export function normalizeEmail(raw:unknown):string|null{
  if(typeof raw!=="string")return null;
  const email=raw.trim().toLowerCase();
  return emailSchema.safeParse(email).success?email:null;
}

/** The only form in which an email address is stored: HMAC-SHA-256 under a server-only key. */
export function emailHash(normalizedEmail:string,key:string):string{
  if(!key)throw new Error("A server key is required to hash email addresses.");
  return createHmac("sha256",key).update(`email|${normalizedEmail}`).digest("hex");
}

/** A rate-limit key for a client address that changes every UTC day, so no address is ever stored. */
export function addressKey(address:string,key:string,nowMs:number):string{
  if(!key)throw new Error("A server key is required to hash client addresses.");
  const day=new Date(nowMs).toISOString().slice(0,10);
  return createHmac("sha256",key).update(`addr|${day}|${address.trim().toLowerCase()}`).digest("hex");
}

export function safeEqual(a:string,b:string):boolean{
  const left=Buffer.from(a),right=Buffer.from(b);
  return left.length===right.length&&timingSafeEqual(left,right);
}

/**
 * Same-origin check for requests that change account state, the same rule Next.js applies to Server Actions:
 * the Origin header must name the host the request was sent to.
 */
export function isSameOrigin(origin:string|null,host:string|null):boolean{
  if(!origin||!host)return false;
  try{ return new URL(origin).host===host; }catch{ return false; }
}
