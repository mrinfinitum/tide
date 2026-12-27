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

/** Stem height for each severity tier on the header timeline, as a share of the plot height. */
export const TIER_HEIGHT:Record<string,number>={"T0-anecdote":.3,"T1-incident":.5,"T2-cascade":.75,"T3-systemic-shock":1};

export interface TimelineMark{id:string;title:string;tier:string;date:string;x:number}

/** Decimal year of an ISO date that may lack a day (mid-month) or month (mid-year). */
function decimalOf(iso:string):number{
  const [year,month,day]=iso.split("-").map(Number);
  if(!month)return year+.5;
  return year+(month-1+(day?(day-1)/31:.5))/12;
}

/**
 * Places verified records on a fromYear–toYear axis, x from 0 to 1 by occurred date (see timelineX for a split axis). Records closer than minGap are
 * nudged apart so every stem stays visible; records outside the range are left out.
 */
/**
 * Where a decimal year sits on a fromYear–toYear axis, 0 to 1. With a split, the years before split.year are drawn
 * narrower and fill the first split.share of the width; the years from split.year on fill the rest.
 */
export function timelineX(year:number,fromYear:number,toYear:number,split?:TimelineSplit):number{
  const end=toYear+1;
  if(!split||split.year<=fromYear||split.year>=end)return (year-fromYear)/(end-fromYear);
  return year<split.year?split.share*(year-fromYear)/(split.year-fromYear):split.share+(1-split.share)*(year-split.year)/(end-split.year);
}
export interface TimelineSplit{year:number;share:number}

export function recordTimeline(items:readonly CompiledRecord[],fromYear:number,toYear:number,minGap=.03,split?:TimelineSplit):TimelineMark[]{
  const marks=items.filter(({record})=>record.status!=="scenario-2045")
    .map(({record})=>({id:record.id,title:record.title,tier:record.taxonomy.severity_tier,date:record.occurred_at,x:timelineX(decimalOf(record.occurred_at),fromYear,toYear,split)}))
    .filter((mark)=>mark.x>=0&&mark.x<=1)
    .sort((a,b)=>a.x-b.x||a.id.localeCompare(b.id));
  for(let i=1;i<marks.length;i++)if(marks[i].x-marks[i-1].x<minGap)marks[i].x=marks[i-1].x+minGap;
  // If nudging pushed the last marks past the end, pull them back from the right.
  if(marks.length&&marks[marks.length-1].x>1){marks[marks.length-1].x=1;for(let i=marks.length-2;i>=0;i--)if(marks[i+1].x-marks[i].x<minGap)marks[i].x=marks[i+1].x-minGap;}
  return marks.map((mark)=>({...mark,x:Number(mark.x.toFixed(4))}));
}

/** Splits records into year groups, newest first, with 2045 scenarios last. Keeps the incoming order within a group. */
export function groupByYear(items:readonly CompiledRecord[]):Array<{key:string;label:string;scenario:boolean;items:CompiledRecord[]}>{
  const groups=new Map<string,{key:string;label:string;scenario:boolean;items:CompiledRecord[]}>();
  for(const item of items){
    const scenario=item.record.status==="scenario-2045";
    const key=scenario?"scenarios":item.record.occurred_at.slice(0,4);
    if(!groups.has(key))groups.set(key,{key,label:scenario?"2045 scenarios":key,scenario,items:[]});
    groups.get(key)!.items.push(item);
  }
  return [...groups.values()].sort((a,b)=>Number(a.scenario)-Number(b.scenario)||b.key.localeCompare(a.key));
}
