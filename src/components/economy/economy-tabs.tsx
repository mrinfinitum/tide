import Link from "next/link";

export const ECONOMY_TABS=[
  {key:"economy",href:"/economy",label:"Economy"},
  {key:"stablecoins",href:"/economy/stablecoins",label:"Stablecoins"},
  {key:"markets",href:"/markets",label:"Markets"},
  {key:"energy",href:"/energy",label:"Energy"},
  {key:"ai",href:"/ai",label:"AI capital"},
] as const;
export type EconomyTab=(typeof ECONOMY_TABS)[number]["key"];

/** The Economy hub's desk tabs, shown at the top of each of its pages (the same pattern as News / Columns).
 *  On phones the row scrolls sideways rather than wrapping. */
export function EconomyTabs({active}:{active:EconomyTab}){
  return <nav aria-label="Economy sections" className="-mx-3 mb-2 overflow-x-auto px-3 [scrollbar-width:none] md:mx-0 md:px-0">
    <div className="flex w-max gap-1.5">{ECONOMY_TABS.map((tab)=><Link key={tab.key} href={tab.href} aria-current={active===tab.key?"page":undefined} className={`pill !px-4 whitespace-nowrap ${active===tab.key?"pill-active":"text-muted"}`}>{tab.label}</Link>)}</div>
  </nav>;
}
