// The newsletter's keys, all derived from one server-only key (EMAIL_HASH_KEY) with HKDF, each for one purpose,
// so no derived key can stand in for another or for the accounts' own email hash.
//   - hash:        a keyed one-way hash of the address, to find a subscriber and refuse duplicates
//   - seal / open: the address encrypted with AES-256-GCM, opened only on the server to send mail
//   - unsubscribe: a permanent per-subscriber token for the unsubscribe link, checked without a database lookup
// No provider logic and no secrets live here: callers pass the server key in.

import {createCipheriv,createDecipheriv,createHmac,hkdfSync,randomBytes,timingSafeEqual} from "node:crypto";

type Purpose="newsletter-hash-v1"|"newsletter-email-v1"|"newsletter-unsubscribe-v1";

function derive(serverKey:string,purpose:Purpose):Buffer{
  if(!serverKey)throw new Error("A server key is required for the newsletter.");
  return Buffer.from(hkdfSync("sha256",serverKey,"frontier-drift",purpose,32));
}

/** 64 hex characters. Takes an already normalized address (trimmed, lower-case). */
export function subscriberHash(normalizedEmail:string,serverKey:string):string{
  return createHmac("sha256",derive(serverKey,"newsletter-hash-v1")).update(`newsletter|${normalizedEmail}`).digest("hex");
}

export function sealEmail(normalizedEmail:string,serverKey:string):string{
  const iv=randomBytes(12);
  const cipher=createCipheriv("aes-256-gcm",derive(serverKey,"newsletter-email-v1"),iv);
  const sealed=Buffer.concat([cipher.update(normalizedEmail,"utf8"),cipher.final()]);
  return ["v1",iv.toString("base64url"),cipher.getAuthTag().toString("base64url"),sealed.toString("base64url")].join(".");
}

/** The address, or null if the value is not one this key sealed. */
export function openEmail(stored:string,serverKey:string):string|null{
  const [version,iv,tag,sealed,extra]=stored.split(".");
  if(version!=="v1"||!iv||!tag||!sealed||extra!==undefined)return null;
  try{
    const decipher=createDecipheriv("aes-256-gcm",derive(serverKey,"newsletter-email-v1"),Buffer.from(iv,"base64url"));
    decipher.setAuthTag(Buffer.from(tag,"base64url"));
    return Buffer.concat([decipher.update(Buffer.from(sealed,"base64url")),decipher.final()]).toString("utf8");
  }catch{
    return null;
  }
}

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function unsubscribeSignature(id:string,serverKey:string):string{
  return createHmac("sha256",derive(serverKey,"newsletter-unsubscribe-v1")).update(`unsubscribe|${id}`).digest("base64url");
}

/** "<subscriber id>.<signature>": put in every newsletter's unsubscribe link. It never expires. */
export function unsubscribeToken(id:string,serverKey:string):string{
  if(!UUID.test(id))throw new Error("Not a subscriber id");
  return `${id}.${unsubscribeSignature(id,serverKey)}`;
}

/** The subscriber id a genuine unsubscribe token names, else null. */
export function readUnsubscribeToken(token:unknown,serverKey:string):string|null{
  if(typeof token!=="string"||token.length>200)return null;
  const [id,signature,extra]=token.split(".");
  if(!id||!signature||extra!==undefined||!UUID.test(id))return null;
  const expected=Buffer.from(unsubscribeSignature(id,serverKey));
  const given=Buffer.from(signature);
  return expected.length===given.length&&timingSafeEqual(expected,given)?id:null;
}
