// Tokens, hashes and email handling for accounts. Pure Node crypto, no I/O, so it is unit-tested.
// Only hashes of tokens are stored; an email address is stored only as a keyed hash.

import {createHash,createHmac,randomBytes,randomInt,timingSafeEqual} from "node:crypto";
import {z} from "zod";

/** A random secret for a cookie or an emailed link (256 bits, URL-safe). */
export function newToken():string{
  return randomBytes(32).toString("base64url");
}

export function sha256Hex(value:string):string{
  return createHash("sha256").update(value).digest("hex");
}

/** A six-digit code for confirming an email address on sign-up. */
export function newCode():string{
  return String(randomInt(0,1_000_000)).padStart(6,"0");
}

/** Accepts what people type for a code ("123 456", "123-456") and returns the six digits, or null. */
export function cleanCode(raw:unknown):string|null{
  if(typeof raw!=="string")return null;
  const digits=raw.replace(/[\s-]/g,"");
  return /^\d{6}$/.test(digits)?digits:null;
}

/**
 * How a code is stored: keyed with the server key and tied to one email hash, so a code is useless for any
 * other address and the stored value can't be reversed by trying all million codes without the key.
 */
export function codeHash(emailHashValue:string,code:string,key:string):string{
  if(!key)throw new Error("A server key is required to hash codes.");
  return createHmac("sha256",key).update(`code|${emailHashValue}|${code}`).digest("hex");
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

/** Hashes of a comma-separated list of addresses (such as ADMIN_EMAILS), under the same key as account emails. */
export function emailHashSet(list:string|undefined,key:string|null):Set<string>{
  if(!list||!key)return new Set();
  return new Set(list.split(",").map(normalizeEmail).filter((email):email is string=>email!==null).map((email)=>emailHash(email,key)));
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
