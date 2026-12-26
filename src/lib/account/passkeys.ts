import "server-only";
import {randomUUID} from "node:crypto";
import {cookies} from "next/headers";
import {
  generateAuthenticationOptions,generateRegistrationOptions,verifyAuthenticationResponse,verifyRegistrationResponse,
  type AuthenticationResponseJSON,type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import {CHALLENGE_MINUTES,RP_NAME,authOrigin,relyingPartyId} from "./config";
import {CHALLENGE_COOKIE,clearCookie,setCookie,type CurrentSession} from "./session";
import {
  createAccount,findPasskey,insertPasskey,listPasskeys,markSessionConfirmed,recordPasskeyUse,saveChallenge,takeChallenge,
  type ChallengePurpose,
} from "./store";
import {newToken,sha256Hex} from "./tokens";

// Passkeys through SimpleWebAuthn, which does the WebAuthn verification. Challenges are single-use rows keyed
// by the hash of a short-lived httpOnly cookie, so a challenge only works in the browser that asked for it.

const CHALLENGE_PATH="/api/account/passkey";
const uuidBytes=(id:string)=>new Uint8Array(Buffer.from(id.replaceAll("-",""),"hex"));
const toBytes=(base64url:string)=>new Uint8Array(Buffer.from(base64url,"base64url"));

export type OptionsResult={ok:true;options:unknown;cookie:string}|{ok:false;status:number;error:string};

async function issue(purpose:ChallengePurpose,accountId:string|null,options:{challenge:string}):Promise<OptionsResult>{
  const token=newToken();
  await saveChallenge(sha256Hex(token),options.challenge,purpose,accountId);
  return {ok:true,options,cookie:setCookie(CHALLENGE_COOKIE,token,{maxAge:CHALLENGE_MINUTES*60,httpOnly:true,path:CHALLENGE_PATH})};
}

export async function passkeyOptions(request:Request,purpose:ChallengePurpose,session:CurrentSession|null):Promise<OptionsResult>{
  const rpID=relyingPartyId(request);
  if(purpose==="sign-in"){
    return issue(purpose,null,await generateAuthenticationOptions({rpID,userVerification:"preferred"}));
  }
  if(purpose==="register"){
    const id=randomUUID();
    return issue(purpose,id,await generateRegistrationOptions({
      rpName:RP_NAME,rpID,userID:uuidBytes(id),userName:`${RP_NAME} account ${id.slice(0,8)}`,attestationType:"none",
      authenticatorSelection:{residentKey:"required",userVerification:"preferred"},
    }));
  }
  if(!session)return {ok:false,status:401,error:"Sign in first."};
  const existing=await listPasskeys(session.accountId);
  if(purpose==="add"){
    return issue(purpose,session.accountId,await generateRegistrationOptions({
      rpName:RP_NAME,rpID,userID:uuidBytes(session.accountId),userName:`${RP_NAME} account ${session.accountId.slice(0,8)}`,attestationType:"none",
      authenticatorSelection:{residentKey:"required",userVerification:"preferred"},
      excludeCredentials:existing.map((key)=>({id:key.credentialId,transports:key.transports})),
    }));
  }
  if(!existing.length)return {ok:false,status:400,error:"This account has no passkey. Confirm by email instead."};
  return issue(purpose,session.accountId,await generateAuthenticationOptions({
    rpID,userVerification:"preferred",allowCredentials:existing.map((key)=>({id:key.credentialId,transports:key.transports})),
  }));
}

export type VerifyResult=
  |{ok:true;purpose:"register"|"sign-in";accountId:string;clear:string}
  |{ok:true;purpose:"add"|"confirm";clear:string}
  |{ok:false;status:number;error:string;clear:string};

/** Checks a passkey response against this browser's challenge and does what the challenge was for. */
export async function verifyPasskey(request:Request,response:unknown,session:CurrentSession|null):Promise<VerifyResult>{
  const clear=clearCookie(CHALLENGE_COOKIE,CHALLENGE_PATH,true);
  const fail=(status:number,error:string):VerifyResult=>({ok:false,status,error,clear});
  const token=(await cookies()).get(CHALLENGE_COOKIE)?.value;
  const challenge=token&&token.length<100?await takeChallenge(sha256Hex(token)):null;
  if(!challenge)return fail(400,"That attempt expired. Please try again.");
  if(!response||typeof response!=="object"||typeof (response as {id?:unknown}).id!=="string")return fail(400,"The passkey response was not readable.");
  const expectedOrigin=authOrigin(request),expectedRPID=relyingPartyId(request);

  try{
    if(challenge.purpose==="register"||challenge.purpose==="add"){
      if(challenge.purpose==="add"&&challenge.accountId!==session?.accountId)return fail(401,"Sign in again to add a passkey.");
      const result=await verifyRegistrationResponse({response:response as RegistrationResponseJSON,expectedChallenge:challenge.challenge,expectedOrigin,expectedRPID,requireUserVerification:false});
      if(!result.verified)return fail(400,"The passkey could not be verified.");
      const {credential}=result.registrationInfo;
      const accountId=challenge.accountId!;
      if(challenge.purpose==="register")await createAccount(accountId);
      await insertPasskey({credentialId:credential.id,accountId,publicKey:Buffer.from(credential.publicKey).toString("base64url"),counter:credential.counter,transports:credential.transports??[]});
      return challenge.purpose==="register"?{ok:true,purpose:"register",accountId,clear}:{ok:true,purpose:"add",clear};
    }

    const stored=await findPasskey((response as AuthenticationResponseJSON).id);
    if(!stored)return fail(400,"That passkey isn't registered here. It may belong to a deleted account.");
    if(challenge.purpose==="confirm"&&(stored.accountId!==challenge.accountId||stored.accountId!==session?.accountId))return fail(401,"Use a passkey for the account you're signed in to.");
    const result=await verifyAuthenticationResponse({
      response:response as AuthenticationResponseJSON,expectedChallenge:challenge.challenge,expectedOrigin,expectedRPID,requireUserVerification:false,
      credential:{id:stored.credentialId,publicKey:toBytes(stored.publicKey),counter:stored.counter,transports:stored.transports},
    });
    if(!result.verified)return fail(400,"The passkey could not be verified.");
    await recordPasskeyUse(stored.credentialId,result.authenticationInfo.newCounter);
    if(challenge.purpose==="confirm"){
      await markSessionConfirmed(session!.tokenHash);
      return {ok:true,purpose:"confirm",clear};
    }
    return {ok:true,purpose:"sign-in",accountId:stored.accountId,clear};
  }catch(error){
    return fail(400,error instanceof Error?`The passkey could not be verified: ${error.message}`:"The passkey could not be verified.");
  }
}
