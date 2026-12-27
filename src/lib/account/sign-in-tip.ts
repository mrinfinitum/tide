// When the home board suggests signing in. The board already saves on this browser without an account; the
// tip only says that signing in carries it to other devices. It never blocks a button and never shows on load.
// It shows only:
//   - to a visitor who is not signed in,
//   - right after they changed the board (Done after editing, or Optimise applied),
//   - once per page view,
//   - and not within SIGN_IN_TIP_DAYS of choosing "Not now".

export const SIGN_IN_TIP_COOKIE="fd-signin-tip";
export const SIGN_IN_TIP_DAYS=90;
export const SIGN_IN_TIP_MAX_AGE=SIGN_IN_TIP_DAYS*24*60*60;

export type SignInTipState={
  signedIn:boolean;
  /** The board's saved form before the change and after it. */
  before:string;
  after:string;
  /** Already shown on this page view. */
  shown:boolean;
  /** "Not now" cookie present (it expires on its own after SIGN_IN_TIP_DAYS). */
  dismissed:boolean;
};

export function shouldShowSignInTip({signedIn,before,after,shown,dismissed}:SignInTipState):boolean{
  return !signedIn&&!shown&&!dismissed&&before!==after;
}

/** True if the cookie header holds a "Not now" choice. */
export function signInTipDismissed(cookieHeader:string):boolean{
  return cookieHeader.split(/;\s*/).some((part)=>part.startsWith(`${SIGN_IN_TIP_COOKIE}=`)&&part.length>SIGN_IN_TIP_COOKIE.length+1);
}
