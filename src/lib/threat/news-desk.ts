import {isThreatCategory,NEWS_DOMAINS,type NewsDomain,type ThreatCategory} from "./taxonomy";

export type DeskView="threats"|"all";

export interface DeskFilters {
  view:DeskView;
  category:ThreatCategory|null;
  domain:NewsDomain|null;
}

interface DeskRowLike {
  publishedAt:string;
  classification:null|{status:string;relevant:boolean|null;domains:string[];signals:{category:string;severity:number}[]};
}

export function parseDeskFilters(params:Record<string,string|string[]|undefined>):DeskFilters{
  const first=(value:string|string[]|undefined)=>Array.isArray(value)?value[0]:value;
  const view=first(params.view)==="all"?"all":"threats";
  const category=first(params.category);
  const domain=first(params.domain);
  return {
    view,
    category:isThreatCategory(category)?category:null,
    domain:domain&&(NEWS_DOMAINS as readonly string[]).includes(domain)?domain as NewsDomain:null,
  };
}

export function maxSeverity(row:DeskRowLike):number{
  return Math.max(0,...(row.classification?.signals??[]).map((signal)=>signal.severity));
}

export function filterDeskRows<Row extends DeskRowLike>(rows:readonly Row[],filters:DeskFilters):Row[]{
  return rows.filter((row)=>{
    const classification=row.classification;
    if(filters.view==="threats"&&!(classification?.status==="classified"&&classification.relevant))return false;
    if(filters.category&&!classification?.signals.some((signal)=>signal.category===filters.category))return false;
    if(filters.domain&&!classification?.domains.includes(filters.domain))return false;
    return true;
  });
}

export function deskQuery(filters:DeskFilters,change:Partial<DeskFilters>):string{
  const next={...filters,...change};
  const params=new URLSearchParams();
  if(next.view==="all")params.set("view","all");
  if(next.category)params.set("category",next.category);
  if(next.domain)params.set("domain",next.domain);
  const query=params.toString();
  return query?`?${query}`:"";
}
