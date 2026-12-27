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
  return placeMarks(items,(year)=>timelineX(year,fromYear,toYear,split),minGap);
}

/** Verified records placed by toX(decimal year), out-of-range ones dropped, and nudged at least minGap apart. */
function placeMarks(items:readonly CompiledRecord[],toX:(year:number)=>number,minGap:number):TimelineMark[]{
  const marks=items.filter(({record})=>record.status!=="scenario-2045")
    .map(({record})=>({id:record.id,title:record.title,tier:record.taxonomy.severity_tier,date:record.occurred_at,x:toX(decimalOf(record.occurred_at))}))
    .filter((mark)=>mark.x>=0&&mark.x<=1)
    .sort((a,b)=>a.x-b.x||a.id.localeCompare(b.id));
  for(let i=1;i<marks.length;i++)if(marks[i].x-marks[i-1].x<minGap)marks[i].x=marks[i-1].x+minGap;
  // If nudging pushed the last marks past the end, pull them back from the right.
  if(marks.length&&marks[marks.length-1].x>1){marks[marks.length-1].x=1;for(let i=marks.length-2;i>=0;i--)if(marks[i+1].x-marks[i].x<minGap)marks[i].x=marks[i+1].x-minGap;}
  return marks.map((mark)=>({...mark,x:Number(mark.x.toFixed(4))}));
}

/** Decimal year of a moment, in UTC. */
export function decimalOfDate(date:Date):number{
  return date.getUTCFullYear()+(date.getUTCMonth()+(date.getUTCDate()-1)/31)/12;
}

/** A labelled position on a timeline axis, 0 to 1. phoneHidden labels are left off on phones; dashed marks a split. */
export interface TimelineTick{x:number;label:string;phoneHidden?:boolean;dashed?:boolean}
/** narrower: on a split axis, how many times narrower each early year is drawn than each later one. */
export interface TimelineView{key:string;label:string;count:number;marks:TimelineMark[];ticks:TimelineTick[];split?:TimelineSplit;narrower?:number}

/** The zoom windows offered over the timeline, ending today. "All" (the whole record range) comes after them. */
export const TIMELINE_WINDOWS=[{key:"6m",label:"6 mo",months:6},{key:"1y",label:"1 yr",months:12},{key:"2y",label:"2 yrs",months:24}] as const;
/** The view phones start on: the shortest window with enough incidents to read as a pattern (see the records page). */
export const PHONE_TIMELINE_VIEW="2y";

const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

/**
 * The incidents of the last `months` months up to `now` on a straight axis, with a tick at the start of every
 * month (6 months), every other month (12) or every quarter (24). January ticks are labelled with the year; on phones
 * the 24-month view labels only January and July.
 */
export function windowView(items:readonly CompiledRecord[],months:number,now:Date,minGap=.02):Pick<TimelineView,"marks"|"ticks">{
  const to=decimalOfDate(now),from=to-months/12;
  const x=(year:number)=>(year-from)/(to-from);
  const step=months<=6?1:months<=12?2:3;
  const ticks:TimelineTick[]=[];
  for(let index=Math.ceil(from*12-1e-9);index/12<=to;index++){
    const month=((index%12)+12)%12;
    if(month%step!==0)continue;
    const year=Math.floor(index/12);
    // Two years of quarters is too many labels for a phone: there only January and July keep theirs.
    ticks.push({x:Number(x(index/12).toFixed(4)),label:month===0?String(year):MONTHS[month],phoneHidden:months>12&&month%6!==0});
  }
  return {marks:placeMarks(items,x,minGap),ticks};
}

/** Every zoom view of the timeline, shortest first, then the whole range on its split axis. */
export function timelineViews(items:readonly CompiledRecord[],now:Date,range:{fromYear:number;toYear:number;split?:TimelineSplit;minGap?:number}):TimelineView[]{
  const {fromYear,toYear,split,minGap=.014}=range;
  const windows=TIMELINE_WINDOWS.map(({key,label,months})=>{const view=windowView(items,months,now);return {key,label,count:view.marks.length,...view};});
  const years=Array.from({length:toYear-fromYear+1},(_,i)=>fromYear+i);
  // Before a split the years are narrow: every other one is labelled, and on phones every fourth.
  const early=(year:number)=>Boolean(split)&&year<split!.year;
  const ticks:TimelineTick[]=years.filter((year)=>!early(year)||(year-fromYear)%2===0)
    .map((year)=>({x:Number(timelineX(year,fromYear,toYear,split).toFixed(4)),label:String(year),phoneHidden:early(year)&&(year-fromYear)%4!==0,dashed:split?.year===year}));
  const marks=recordTimeline(items,fromYear,toYear,minGap,split);
  const narrower=split?Math.round(((1-split.share)/(toYear+1-split.year))/(split.share/(split.year-fromYear))):undefined;
  return [...windows,{key:"all",label:"All",count:marks.length,marks,ticks,split,narrower}];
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
