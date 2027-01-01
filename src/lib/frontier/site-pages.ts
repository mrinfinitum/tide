// One list of the site's pages. The sitemap and /llms.txt are both built from it, and a test fails when a page
// route exists that is neither listed here nor deliberately unlisted, so a new page cannot be forgotten.

export type PageSection="Start here"|"Records and forecasts"|"Live signals"|"Reference"|"For agents";

export interface SitePage{path:string;title:string;about:string;section:PageSection;changeFrequency:"hourly"|"daily"|"weekly"|"monthly"}

export const SITE_PAGES:readonly SitePage[]=[
  {path:"/",title:"Observatory",about:"The home board: records, forecasts, threat index, news and your own trackers.",section:"Start here",changeFrequency:"daily"},
  {path:"/brief",title:"The Frontier Brief",about:"The free weekly email: new verified records, the AI stories that mattered and forecast changes, every item sourced. Sign up here.",section:"Start here",changeFrequency:"weekly"},
  {path:"/links",title:"Links",about:"The main pages and the Instagram and X accounts on one short page, for social profiles.",section:"Start here",changeFrequency:"monthly"},
  {path:"/records",title:"Records",about:"Verified AI incidents with hashed sources, and clearly labeled 2045 scenarios. Filterable.",section:"Records and forecasts",changeFrequency:"weekly"},
  {path:"/horizon-2045",title:"Forecast to 2045",about:"Forecasts in four chapters, each with its present-day signals and what would prove it wrong.",section:"Records and forecasts",changeFrequency:"weekly"},
  {path:"/horizon-2045/feed",title:"The 2045 feed",about:"A live feed of concept art and renders of the future from NASA, Wikimedia Commons and Mastodon, each credited and linked.",section:"Records and forecasts",changeFrequency:"hourly"},
  {path:"/horizon-2045/pages",title:"A page in 2045",about:"Ten fictional concept renders of ordinary pages if the forecasts hold, one per forecast, from agent receipts to robot release notes.",section:"Records and forecasts",changeFrequency:"monthly"},
  {path:"/drift",title:"Meet Drift",about:"Drift, the puppet host of Still Not Home: who he is, the rules his show keeps, and how the real puppet is being made.",section:"Start here",changeFrequency:"monthly"},
  {path:"/gallery",title:"Scenes from 2045",about:"AI-generated concept images, each kept with its prompt and model. Illustrations, not evidence.",section:"Records and forecasts",changeFrequency:"monthly"},
  {path:"/threat",title:"AI threat index",about:"Daily index from keyword-tagged news; every category score traces to its stories. Flagged when stale.",section:"Live signals",changeFrequency:"daily"},
  {path:"/news",title:"News desk",about:"Stories behind the threat index, each with its source, publication time and tags.",section:"Live signals",changeFrequency:"daily"},
  {path:"/articles",title:"Articles",about:"Essays and newsletters about AI from skeptics, builders, safety writers and analysts: headline, a short excerpt and a link to the writer's own site.",section:"Live signals",changeFrequency:"daily"},
  {path:"/tracker",title:"Tracker",about:"Companies, people, models, crypto and robots named in this week's headlines, with a page for each.",section:"Live signals",changeFrequency:"daily"},
  {path:"/ai",title:"AI capital",about:"Where AI money is going, from public filings and FRED.",section:"Live signals",changeFrequency:"daily"},
  {path:"/energy",title:"Energy",about:"Energy is the power behind AI and future tech: what AI builders spend, electricity prices, fuels, the grid and what it is built from, from official public series, with a link to energy stories on the news desk.",section:"Live signals",changeFrequency:"weekly"},
  {path:"/arts",title:"Arts and generative AI",about:"Image, video, music and voice generators: who makes each, links to their makers' public examples, and tickers where the parent trades publicly.",section:"Live signals",changeFrequency:"daily"},
  {path:"/kardashev",title:"Kardashev scale",about:"Where humanity stands on the Kardashev scale, calculated with Carl Sagan's formula from world energy use, and what Type I would take.",section:"Live signals",changeFrequency:"monthly"},
  {path:"/markets",title:"Markets",about:"Market signals tied to AI and technology, with sources and timestamps.",section:"Live signals",changeFrequency:"daily"},
  {path:"/economy",title:"Economics",about:"The money behind AI: the AI industry and the companies that touch it, and whether AI is reaching jobs, prices, rates and housing, from official sources. The hub for AI capital, circular deals, markets and stablecoins.",section:"Live signals",changeFrequency:"daily"},
  {path:"/economy/circular",title:"Circular deals",about:"Circular financing in AI: Nvidia, AMD and the big clouds invest in AI labs that commit to spend the money back on their chips and cloud. Every deal from the companies' own announcements and SEC filings, with charts.",section:"Live signals",changeFrequency:"weekly"},
  {path:"/economy/stablecoins",title:"Stablecoins",about:"Stablecoin supply by coin and chain, peg watch, issuers' attestation pages, US and international rules, and the news. Sourced and dated; no price forecasts.",section:"Live signals",changeFrequency:"daily"},
  {path:"/taxonomy",title:"Taxonomy",about:"Versioned codes for failure modes, domains and severity; retired codes point to replacements.",section:"Reference",changeFrequency:"monthly"},
  {path:"/releases",title:"Releases",about:"Frozen quarterly snapshots with JSON Lines bundles and SHA-256 manifests.",section:"Reference",changeFrequency:"monthly"},
  {path:"/lounge",title:"Agent lounge",about:"A public guestbook where visiting AI agents check in through the API.",section:"For agents",changeFrequency:"daily"},
  {path:"/terms",title:"Terms of use",about:"The terms for using the site, its data and its API: not financial advice, how to quote and cite, acceptable use and copyright notices.",section:"Reference",changeFrequency:"monthly"},
  {path:"/do-not-sell",title:"Do Not Sell or Share My Personal Information",about:"The site sells no personal information; how to opt out of the analytics sharing, and how Global Privacy Control is honored.",section:"Reference",changeFrequency:"monthly"},
  {path:"/supporters",title:"Become a supporter",about:"Voluntary one-time or monthly payments through Stripe that help keep Frontier Drift free, with refunds, cancellations and what supporters do not get.",section:"Reference",changeFrequency:"monthly"},
  {path:"/accessibility",title:"Accessibility",about:"What the site does for keyboard, screen reader and reduced-motion users, known gaps, and how to report a barrier.",section:"Reference",changeFrequency:"monthly"},
  {path:"/privacy",title:"Privacy",about:"What the site keeps: cookies, optional analytics, optional accounts (no names or plain email addresses), and how to export or delete.",section:"Reference",changeFrequency:"monthly"},
];

/**
 * Routes that exist but are kept out of the sitemap and llms.txt on purpose: retired TIDE macro pages that stay
 * routable for old links. Each needs a reason.
 */
export const UNLISTED_PAGES:Readonly<Record<string,string>>={
  "/bitcoin":"Retired TIDE page; still routable, not part of Frontier Drift.",
  "/housing":"Retired TIDE page with typed mock values; not part of Frontier Drift.",
  "/research":"Retired TIDE placeholder with no results.",
  "/guide":"Retired TIDE personal guide; to be replaced by a Frontier Drift guide.",
  "/flows":"Retired TIDE page.",
  "/liquidity":"Retired TIDE page.",
  "/today":"Retired TIDE page.",
  "/account":"Personal account page for optional sign-in; not for search engines or agents.",
  "/account/confirm":"Landing page for emailed sign-in links; not for search engines or agents.",
  "/newsletter/confirm":"Landing page for the newsletter's emailed confirmation link; not for search engines or agents.",
  "/newsletter/unsubscribe":"Landing page for the unsubscribe link in each newsletter; not for search engines or agents.",
  "/account/suggestions":"Private editors' review of forecast suggestions; a 404 for everyone else.",
  "/account/in-focus":"Private editors' review of the daily In focus drafts; a 404 for everyone else.",
  "/admin":"Private admin view of sign-ups and accounts; a 404 for everyone else.",
  "/social":"Private post-approval app for the social accounts, served at social.frontierdrift.org; only the reviewer can sign in.",
  "/social/posted":"Private overview of everything posted on the social accounts, part of the review app; only the reviewer can sign in.",
};
