// Primary navigation. Economy is a hub (decided 26 Dec 2026, reversing the earlier footer-only choice): its desk
// tabs reach Stablecoins, Markets and AI capital, which all highlight Economy in this bar. Energy has its own item
// (27 Dec 2026): it is the power behind AI and future tech. Arts has its own item (26 Dec 2026): image, video, music and voice generators. Eleven items: phones show five rows of two and the last item alone, full width. Retired macro pages remain routable but unlinked. Columns has its own
// item (26 Dec 2026, no longer a tab under News); the Agent lounge is linked from the footer only.
export const PRIMARY_NAV=[
  {href:"/",key:"home",label:"Observatory"},
  {href:"/records",key:"records",label:"Records"},
  {href:"/horizon-2045",key:"horizon",label:"Forecast"},
  {href:"/tracker",key:"tracker",label:"Tracker"},
  {href:"/threat",key:"threat",label:"Threat"},
  {href:"/news",key:"news",label:"News"},
  {href:"/economy",key:"economy",label:"Economics"},
  {href:"/energy",key:"energy",label:"Energy"},
  {href:"/arts",key:"arts",label:"Arts"},
  {href:"/articles",key:"articles",label:"Articles"},
  {href:"/gallery",key:"gallery",label:"2045"},
] as const;

/** Columns of the phone nav grid: every item visible; an odd last item spans the whole row. */
export const PHONE_NAV_COLUMNS=2;

/**
 * Footer columns, grouped by subject (27 Dec 2026; before, almost every page sat under one "Live signals" column).
 * Every page in SITE_PAGES has a link here except the home page and the legal pages, which the footer's bottom line
 * links (see LEGAL_LINKS in legal.ts).
 */
export const FOOTER_GROUPS=[
  {title:"Records & forecasts",links:[["Records","/records"],["Forecast to 2045","/horizon-2045"],["The 2045 feed","/horizon-2045/feed"],["A page in 2045","/horizon-2045/pages"],["Scenes from 2045","/gallery"]]},
  {title:"AI & tech",links:[["Threat index","/threat"],["News desk","/news"],["Tracker","/tracker"],["AI capital","/ai"]]},
  {title:"Economy & energy",links:[["Economics","/economy"],["Markets","/markets"],["Circular deals","/economy/circular"],["Stablecoins","/economy/stablecoins"],["Energy","/energy"],["Kardashev scale","/kardashev"]]},
  {title:"Culture & articles",links:[["Articles","/articles"],["Arts","/arts"],["Meet Drift","/drift"]]},
  {title:"Reference",links:[["Taxonomy","/taxonomy"],["Releases","/releases"],["Links","/links"],["Supporters","/supporters"],["The Frontier Brief","/brief"]]},
  {title:"Machine-readable",links:[["Agent lounge","/lounge"],["llms.txt","/llms.txt"],["Latest release JSON","/api/v1/releases/latest.json"],["did.json","/.well-known/did.json"],["Sitemap","/sitemap.xml"]]},
] as const;

/** Pages the footer columns leave out on purpose, because the footer links them elsewhere or the logo does. */
export const FOOTER_OMITTED=["/","/terms","/privacy","/do-not-sell","/accessibility"] as const;
