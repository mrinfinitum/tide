// Summaries of the record set for the /records page visuals. Every number here is a count over the
// published records themselves; nothing is estimated or filled in.
import type {CompiledRecord,HarmLevel} from "@/lib/schema";

export const HARM_DIMENSIONS=[
  {key:"physical",label:"Physical"},
  {key:"economic",label:"Economic"},
  {key:"legal_regulatory",label:"Legal"},
  {key:"provenance_integrity",label:"Provenance"},
] as const;
export type HarmDimension=(typeof HARM_DIMENSIONS)[number]["key"];

/** Ordinal weight for drawing a harm level; unknown is not a level and is drawn apart. */
export const HARM_WEIGHT:Record<HarmLevel,number|null>={none:0,limited:1,material:2,severe:3,unknown:null};

export interface Counted{value:string;count:number}

/** How many records carry each value of a list field (domains or modes), most common first, ties by name. */
export function countTags(items:readonly CompiledRecord[],field:"domains"|"modes"):Counted[]{
  const counts=new Map<string,number>();
  for(const item of items) for(const value of new Set(item.record.taxonomy[field])) counts.set(value,(counts.get(value)??0)+1);
  return [...counts].map(([value,count])=>({value,count})).sort((a,b)=>b.count-a.count||a.value.localeCompare(b.value));
}

/** Records per severity tier, in tier order (T1, T2, T3...), split into verified and scenario. */
export function tierBreakdown(items:readonly CompiledRecord[]):Array<{tier:string;verified:number;scenario:number}>{
  const tiers=new Map<string,{tier:string;verified:number;scenario:number}>();
  for(const {record} of items){
    const tier=record.taxonomy.severity_tier;
    const row=tiers.get(tier)??{tier,verified:0,scenario:0};
    if(record.status==="scenario-2045")row.scenario++;else row.verified++;
    tiers.set(tier,row);
  }
  return [...tiers.values()].sort((a,b)=>a.tier.localeCompare(b.tier,undefined,{numeric:true}));
}

/** Sources behind the records: how many, and how many carry a content hash. */
export function evidenceTotals(items:readonly CompiledRecord[]):{sources:number;hashed:number;publishers:number}{
  const evidence=items.flatMap((item)=>item.record.evidence);
  return {sources:evidence.length,hashed:evidence.filter((source)=>Boolean(source.content_hash)).length,publishers:new Set(evidence.map((source)=>source.publisher)).size};
}

/** One row per record for the harm grid, newest verified first, then scenarios. */
export function harmGrid(items:readonly CompiledRecord[]):Array<{id:string;title:string;scenario:boolean;levels:Record<HarmDimension,HarmLevel>}>{
  return items.map(({record})=>({id:record.id,title:record.title,scenario:record.status==="scenario-2045",
    levels:Object.fromEntries(HARM_DIMENSIONS.map(({key})=>[key,record.harms[key]])) as Record<HarmDimension,HarmLevel>}))
    .sort((a,b)=>Number(a.scenario)-Number(b.scenario)||b.id.localeCompare(a.id));
}
