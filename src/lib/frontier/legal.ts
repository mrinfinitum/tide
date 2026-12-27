// The legal pages and the footer's bottom line. Terms, Privacy, Do Not Sell or Share and Accessibility are linked
// from that line on every page (not from the subject columns), with the copyright notice.

export const COPYRIGHT_LINE="© 2027 Frontier Drift";

/** When the legal pages were last changed. Each page shows it; change it with the text. */
export const LEGAL_UPDATED="27 December 2026";

export const LEGAL_LINKS=[
  {href:"/terms",label:"Terms"},
  {href:"/privacy",label:"Privacy"},
  {href:"/do-not-sell",label:"Do Not Sell or Share My Personal Information"},
  {href:"/accessibility",label:"Accessibility"},
] as const;

/**
 * Global Privacy Control: a browser setting that asks sites not to sell or share the visitor's data. Browsers send
 * it as the `Sec-GPC: 1` request header (and as navigator.globalPrivacyControl). We treat it as declining analytics,
 * which is the only sharing the site does. Any other value, or no header, is not a signal.
 */
export function gpcRequested(header:string|null|undefined):boolean{
  return header?.trim()==="1";
}

/** The analytics choice that applies: a GPC signal wins over a saved "granted". */
export function effectiveConsent<T extends string>(saved:T|null,gpc:boolean):T|"denied"|null{
  return gpc?"denied":saved;
}
