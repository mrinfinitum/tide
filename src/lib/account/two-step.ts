import "server-only";
import {cookies} from "next/headers";
import {LOGIN_LINK_MINUTES} from "./config";
import {clearCookie,setCookie} from "./session";
import {deleteLoginToken,listPasskeys,peekLoginToken,saveLoginToken,totpFor} from "./store";
import {newToken,sha256Hex} from "./tokens";

// The pending second step of a sign-in. A correct password (or, for an account with an authenticator app, an
// emailed link) doesn't sign the browser in: it stores a single-use pending token, sends it as an httpOnly
// cookie, and the browser finishes with an authenticator code, an emailed code or a passkey. A passkey alone is
// already two factors (the device and its screen lock), and creating an account takes an emailed code and a
// password, so neither asks again.

export const TWO_STEP_COOKIE="fd-two-step";

/** The ways this pending sign-in can be finished. Email is offered only after a password, never after a link. */
export type TwoStepMethods={app:boolean;email:boolean;passkey:boolean};
export type FirstFactor="password"|"email";

export async function twoStepMethods(accountId:string,first:FirstFactor):Promise<TwoStepMethods>{
  const [app,passkeys]=await Promise.all([totpFor(accountId),listPasskeys(accountId)]);
  return {app:app!==null,email:first==="password",passkey:passkeys.length>0};
}

/** Starts the second step and returns the cookie that carries it, with the ways to finish it. */
export async function startTwoStep(accountId:string,emailHash:string,first:FirstFactor):Promise<{cookies:string[];methods:TwoStepMethods}>{
  const token=newToken();
  await saveLoginToken(sha256Hex(token),emailHash,first==="password"?"two-step-password":"two-step-email",accountId);
  return {cookies:[setCookie(TWO_STEP_COOKIE,token,{maxAge:LOGIN_LINK_MINUTES*60,httpOnly:true})],methods:await twoStepMethods(accountId,first)};
}

export type PendingTwoStep={tokenHash:string;accountId:string;emailHash:string;first:FirstFactor};

/** This browser's pending second step, or null if there is none or it expired. */
export async function pendingTwoStep():Promise<PendingTwoStep|null>{
  const token=(await cookies()).get(TWO_STEP_COOKIE)?.value;
  if(!token||token.length>100)return null;
  const tokenHash=sha256Hex(token);
  const row=await peekLoginToken(tokenHash);
  if(!row?.accountId||(row.purpose!=="two-step-password"&&row.purpose!=="two-step-email"))return null;
  return {tokenHash,accountId:row.accountId,emailHash:row.emailHash,first:row.purpose==="two-step-password"?"password":"email"};
}

/** Uses up the pending step once it is finished, and returns the cookie that clears it. */
export async function endTwoStep(pending:PendingTwoStep|null):Promise<string[]>{
  if(pending)await deleteLoginToken(pending.tokenHash);
  return [clearCookie(TWO_STEP_COOKIE,"/",true)];
}
