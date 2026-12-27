// Authenticator-app codes (TOTP, RFC 6238: HMAC-SHA-1, 30-second steps, 6 digits), the format every common
// authenticator app reads. The shared secret is stored only encrypted (AES-256-GCM) under a key derived from
// the server's email-hash key, so a copy of the database alone can't produce codes. No server-only import, so
// tests can run it.
import {createCipheriv,createDecipheriv,createHmac,hkdfSync,randomBytes,timingSafeEqual} from "node:crypto";

export const TOTP_STEP_SECONDS=30;
export const TOTP_DIGITS=6;
/** Codes from one step either side of now are accepted, for clocks that drift a little. */
export const TOTP_WINDOW=1;
export const TOTP_ISSUER="Frontier Drift";

const BASE32="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes:Uint8Array):string{
  let bits=0,value=0,out="";
  for(const byte of bytes){
    value=(value<<8)|byte;bits+=8;
    while(bits>=5){out+=BASE32[(value>>>(bits-5))&31];bits-=5;}
  }
  if(bits>0)out+=BASE32[(value<<(5-bits))&31];
  return out;
}

export function base32Decode(text:string):Uint8Array|null{
  const clean=text.replace(/[\s=-]/g,"").toUpperCase();
  if(!clean||/[^A-Z2-7]/.test(clean))return null;
  let bits=0,value=0;const out:number[]=[];
  for(const char of clean){
    value=(value<<5)|BASE32.indexOf(char);bits+=5;
    if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}
  }
  return Uint8Array.from(out);
}

/** A new 160-bit secret, as the base32 text an authenticator app takes. */
export const newTotpSecret=()=>base32Encode(randomBytes(20));

/** The HOTP value (RFC 4226) for one counter. */
export function hotp(secret:Uint8Array,counter:number,digits=TOTP_DIGITS):string{
  const message=Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const mac=createHmac("sha1",secret).update(message).digest();
  const offset=mac[mac.length-1]&15;
  const binary=((mac[offset]&127)<<24)|(mac[offset+1]<<16)|(mac[offset+2]<<8)|mac[offset+3];
  return String(binary%10**digits).padStart(digits,"0");
}

export const totpStep=(nowMs:number)=>Math.floor(nowMs/1000/TOTP_STEP_SECONDS);

/** Digits only, so "123 456" and "123-456" work; null unless exactly six digits. */
export function cleanTotpCode(raw:unknown):string|null{
  if(typeof raw!=="string")return null;
  const code=raw.replace(/[\s-]/g,"");
  return /^\d{6}$/.test(code)?code:null;
}

/**
 * The step a code matches, or null. A step at or before `lastStep` is refused, so a code that was already used
 * (or an older one) can't be used again.
 */
export function matchTotp(secretBase32:string,code:string,nowMs:number,lastStep:number|null=null):number|null{
  const secret=base32Decode(secretBase32);
  if(!secret||!/^\d{6}$/.test(code))return null;
  const now=totpStep(nowMs);
  for(let step=now-TOTP_WINDOW;step<=now+TOTP_WINDOW;step++){
    if(lastStep!==null&&step<=lastStep)continue;
    if(timingSafeEqual(Buffer.from(hotp(secret,step)),Buffer.from(code)))return step;
  }
  return null;
}

/** The otpauth:// link an authenticator app reads from the QR code. The label names no one: just the site. */
export function totpUri(secretBase32:string,label="Account"):string{
  const name=encodeURIComponent(`${TOTP_ISSUER}:${label}`);
  const params=new URLSearchParams({secret:secretBase32,issuer:TOTP_ISSUER,algorithm:"SHA1",digits:String(TOTP_DIGITS),period:String(TOTP_STEP_SECONDS)});
  return `otpauth://totp/${name}?${params.toString()}`;
}

/* Encryption at rest */

function secretKey(serverKey:string):Buffer{
  if(!serverKey)throw new Error("A server key is required to protect authenticator secrets.");
  return Buffer.from(hkdfSync("sha256",serverKey,"frontier-drift","totp-secret-v1",32));
}

export function sealTotpSecret(secretBase32:string,serverKey:string):string{
  const iv=randomBytes(12);
  const cipher=createCipheriv("aes-256-gcm",secretKey(serverKey),iv);
  const sealed=Buffer.concat([cipher.update(secretBase32,"utf8"),cipher.final()]);
  return ["v1",iv.toString("base64url"),cipher.getAuthTag().toString("base64url"),sealed.toString("base64url")].join(".");
}

export function openTotpSecret(stored:string,serverKey:string):string|null{
  const [version,iv,tag,sealed]=stored.split(".");
  if(version!=="v1"||!iv||!tag||!sealed)return null;
  try{
    const decipher=createDecipheriv("aes-256-gcm",secretKey(serverKey),Buffer.from(iv,"base64url"));
    decipher.setAuthTag(Buffer.from(tag,"base64url"));
    return Buffer.concat([decipher.update(Buffer.from(sealed,"base64url")),decipher.final()]).toString("utf8");
  }catch{
    return null;
  }
}
