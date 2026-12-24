// Where the site is served today, and the permanent identifier domain records are minted under.
// NEXT_PUBLIC_SITE_URL drives <link rel="canonical">, sitemaps and absolute URLs. It defaults to the
// current deployment until frontierdrift.org is cut over, so canonicals never point at a dead host.
export const SITE_URL=(process.env.NEXT_PUBLIC_SITE_URL??"https://tide-jade.vercel.app").replace(/\/$/,"");
export const SITE_HOST=new URL(SITE_URL).host;
/** Permanent identifier domain. Record IDs and DIDs are minted here even before DNS points to it. */
export const IDENTIFIER_HOST="frontierdrift.org";
export const SITE_NAME="Frontier Drift";
export const SITE_DESCRIPTION="A non-commercial public index of technology risk drift, from the 2026 baseline to 2045: sourced incident records, versioned taxonomy, frozen releases and clearly labelled forecasts.";
export const absoluteUrl=(path:string)=>`${SITE_URL}${path.startsWith("/")?path:`/${path}`}`;
