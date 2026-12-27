// Primary navigation. Economy is a hub (decided 26 Dec 2026, reversing the earlier footer-only choice): its desk
// tabs reach Stablecoins, Markets, Energy and AI capital, which all highlight Economy in this bar. Nine items:
// phones show them as three rows of three. Retired macro pages remain routable but unlinked. Columns has its own
// item (26 Dec 2026, no longer a tab under News); the Agent lounge is linked from the footer only.
export const PRIMARY_NAV=[
  {href:"/",key:"home",label:"Observatory"},
  {href:"/records",key:"records",label:"Records"},
  {href:"/horizon-2045",key:"horizon",label:"Forecast"},
  {href:"/tracker",key:"tracker",label:"Tracker"},
  {href:"/threat",key:"threat",label:"Threat"},
  {href:"/news",key:"news",label:"News"},
  {href:"/economy",key:"economy",label:"Economy"},
  {href:"/columns",key:"columns",label:"Columns"},
  {href:"/gallery",key:"gallery",label:"2045"},
] as const;

/** Columns of the phone nav grid: every item visible, in full rows. */
export const PHONE_NAV_COLUMNS=3;
