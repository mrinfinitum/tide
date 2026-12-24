import type {RecordFilters} from "./records";
import {CURRENT_TAXONOMY,eraSlug} from "./taxonomy";

/** Query string for the records index with one filter changed (null clears it). */
export function recordsQuery(filters:RecordFilters,change:Partial<Record<keyof RecordFilters,string|null>>):string{
  const next={...filters,...change};
  const params=new URLSearchParams();
  for(const [key,value] of Object.entries(next))if(value)params.set(key,value);
  const text=params.toString();
  return text?`/records?${text}`:"/records";
}

const STATUS_LABELS:Record<string,string>={verified:"Verified","scenario-2045":"2045 scenario",disputed:"Disputed",retracted:"Retracted"};

/** Human label for a filter value, from the current taxonomy where one exists. */
export function filterLabel(key:string,value:string):string{
  if(key==="status")return STATUS_LABELS[value]??value;
  const slug=key==="era"?eraSlug(value):value;
  return CURRENT_TAXONOMY.entries.find((entry)=>entry.slug===slug)?.label??value;
}
