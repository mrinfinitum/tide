// Password hashing for accounts. Pure Node crypto, no I/O, so it is unit-tested.
// Passwords are stored only as scrypt hashes with a random salt per password. The parameters are kept in the
// stored string, so they can be raised later without breaking existing passwords.

import {randomBytes,scrypt as scryptCallback,timingSafeEqual,type ScryptOptions} from "node:crypto";

const scrypt=(password:string,salt:Buffer,length:number,options:ScryptOptions)=>new Promise<Buffer>((resolve,reject)=>{
  scryptCallback(password,salt,length,options,(error,key)=>error?reject(error):resolve(key));
});

/** OWASP's scrypt setting: N=2^17, r=8, p=1 (about 128 MiB and a few hundred milliseconds per hash). */
const COST_LOG2=17,BLOCK=8,PARALLEL=1,KEY_BYTES=32,SALT_BYTES=16;
const memoryFor=(costLog2:number,block:number)=>256*2**costLog2*block;

export const PASSWORD_MIN=10;
export const PASSWORD_MAX=128;

/** Problems with a new password, or null if it is fine. Length rules only, as NIST recommends. */
export function newPasswordProblem(password:string,email?:string|null):string|null{
  const length=[...password].length;
  if(length<PASSWORD_MIN)return `Use at least ${PASSWORD_MIN} characters.`;
  if(length>PASSWORD_MAX)return `Use at most ${PASSWORD_MAX} characters.`;
  if(/^(.)\1*$/u.test(password))return "Use more than one repeated character.";
  const lowered=password.trim().toLowerCase();
  if(email&&(lowered===email||lowered===email.split("@")[0]))return "Don't use your email address as your password.";
  return null;
}

export async function hashPassword(password:string,costLog2=COST_LOG2):Promise<string>{
  const salt=randomBytes(SALT_BYTES);
  const key=await scrypt(password.normalize("NFKC"),salt,KEY_BYTES,{N:2**costLog2,r:BLOCK,p:PARALLEL,maxmem:memoryFor(costLog2,BLOCK)});
  return ["scrypt",costLog2,BLOCK,PARALLEL,salt.toString("base64url"),key.toString("base64url")].join("$");
}

/** True if the password matches the stored hash. A malformed stored value never matches. */
export async function verifyPassword(password:string,stored:string):Promise<boolean>{
  const [scheme,cost,block,parallel,saltText,keyText]=stored.split("$");
  const costLog2=Number(cost),r=Number(block),p=Number(parallel);
  if(scheme!=="scrypt"||!Number.isInteger(costLog2)||costLog2<10||costLog2>20||!Number.isInteger(r)||r<1||r>32||!Number.isInteger(p)||p<1||p>16||!saltText||!keyText)return false;
  const expected=Buffer.from(keyText,"base64url");
  if(expected.length<16)return false;
  const key=await scrypt(password.normalize("NFKC"),Buffer.from(saltText,"base64url"),expected.length,{N:2**costLog2,r,p,maxmem:memoryFor(costLog2,r)});
  return timingSafeEqual(key,expected);
}

/** True if a stored hash uses weaker settings than today's, so it should be replaced at the next sign-in. */
export function needsRehash(stored:string):boolean{
  const [scheme,cost]=stored.split("$");
  return scheme!=="scrypt"||Number(cost)<COST_LOG2;
}

let decoy:Promise<string>|null=null;
/**
 * Spends the same time as a real check when no account matches, so response times don't reveal which email
 * addresses have accounts.
 */
export async function verifyDecoy(password:string):Promise<false>{
  decoy??=hashPassword(randomBytes(18).toString("base64url"));
  await verifyPassword(password,await decoy);
  return false;
}
