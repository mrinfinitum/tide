// Cloudflare Turnstile, a bot check on the forms that create accounts, sign in with a password or send emails.
// It is on only when both keys are set in the hosting environment: TURNSTILE_SITE_KEY (public, sent to the page)
// and TURNSTILE_SECRET_KEY (server-only, used here to ask Cloudflare whether a token is genuine). With either
// key missing, every check passes and sign-in works exactly as before. Docs:
// https://developers.cloudflare.com/turnstile/get-started/server-side-validation/

export const SITEVERIFY_URL="https://challenges.cloudflare.com/turnstile/v0/siteverify";
const SERVER_SIDE_ERRORS=new Set(["internal-error","missing-input-secret","invalid-input-secret"]);

/** The action names each form sends, so a token made for one form can't be replayed on another. */
export const TURNSTILE_ACTIONS={signup:"signup",signin:"signin",email:"email",newsletter:"newsletter"} as const;
export type TurnstileAction=(typeof TURNSTILE_ACTIONS)[keyof typeof TURNSTILE_ACTIONS];

type Env=Record<string,string|undefined>;

export function turnstileConfig(env:Env=process.env):{siteKey:string;secret:string}|null{
  const siteKey=env.TURNSTILE_SITE_KEY?.trim();
  const secret=env.TURNSTILE_SECRET_KEY?.trim();
  return siteKey&&secret?{siteKey,secret}:null;
}

/** The public key for the page, or null when the check is off. Never returns the secret. */
export const turnstileSiteKey=(env:Env=process.env)=>turnstileConfig(env)?.siteKey??null;

/** The token the page sent with a form, if it is plausible (Cloudflare tokens are at most 2048 characters). */
export function readTurnstileToken(body:unknown):string|null{
  if(!body||typeof body!=="object")return null;
  const token=(body as {turnstileToken?:unknown}).turnstileToken;
  return typeof token==="string"&&token.length>0&&token.length<=2048?token:null;
}

/** A request's host without its port, the form Cloudflare reports. */
export const bareHost=(host:string|null)=>host?host.replace(/:\d+$/,"").toLowerCase():null;

/**
 * Whether Cloudflare's siteverify answer accepts the token. In strict mode (production) the token must also have
 * been made on this host and for this form; Cloudflare's test keys report example.com and no action, so local
 * development checks only `success`.
 */
export function acceptsSiteverify(data:unknown,expected:{action:TurnstileAction;hostname:string|null;strict:boolean}):boolean{
  if(!data||typeof data!=="object")return false;
  const answer=data as {success?:unknown;action?:unknown;hostname?:unknown};
  if(answer.success!==true)return false;
  if(!expected.strict)return true;
  return answer.action===expected.action&&typeof answer.hostname==="string"&&answer.hostname.toLowerCase()===expected.hostname;
}

/**
 * Asks Cloudflare about a token. "pass" and "fail" are Cloudflare's verdict; "unavailable" means Cloudflare could
 * not be reached or answered with an error, which callers treat as a pass so an outage never locks people out
 * (the per-address and per-email rate limits still apply).
 */
export async function verifyTurnstile(input:{token:string;secret:string;remoteIp:string|null;action:TurnstileAction;hostname:string|null;strict:boolean;fetcher?:typeof fetch;timeoutMs?:number}):Promise<"pass"|"fail"|"unavailable">{
  const form=new URLSearchParams({secret:input.secret,response:input.token});
  if(input.remoteIp)form.set("remoteip",input.remoteIp);
  try{
    const response=await (input.fetcher??fetch)(SITEVERIFY_URL,{method:"POST",body:form,signal:AbortSignal.timeout(input.timeoutMs??5000)});
    if(!response.ok)return "unavailable";
    const data:unknown=await response.json();
    // Cloudflare's own errors and a wrong secret key are our side's problem, not the visitor's: don't block them.
    const codes=data&&typeof data==="object"?(data as {"error-codes"?:unknown})["error-codes"]:undefined;
    if(Array.isArray(codes)&&codes.some((code)=>SERVER_SIDE_ERRORS.has(String(code))))return "unavailable";
    return acceptsSiteverify(data,input)?"pass":"fail";
  }catch{
    return "unavailable";
  }
}
