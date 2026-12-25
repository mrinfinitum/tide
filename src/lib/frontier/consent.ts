// Analytics consent. Google Analytics loads only after a visitor accepts; until then (and after a decline)
// no analytics script runs and no analytics cookie is set. The choice is one first-party cookie.

export const CONSENT_COOKIE="fd-consent";
export const CONSENT_MAX_AGE=60*60*24*180; // ask again after six months
export type Consent="granted"|"denied";

export function parseConsent(raw:string|undefined|null):Consent|null{
  return raw==="granted"||raw==="denied"?raw:null;
}

export const GTM_ID="GTM-53LTV5R7";
/** The snippet that starts Google Tag Manager; shared by the server render and the in-page accept. */
export const GTM_INIT=`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});`;
export const GTM_SRC=`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
