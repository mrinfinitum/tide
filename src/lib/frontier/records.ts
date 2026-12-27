// Read access to the compiled Frontier Drift index (written by scripts/build-manifests.ts and bundled
// into the app, so pages never depend on reading files at request time).
import {z} from "zod";
import generated from "./generated/index.json";
import {compiledRecordSchema,latestSchema,releaseManifestSchema,type LatestPointer,type CompiledRecord,type FrontierRecord,type ReleaseManifest} from "@/lib/schema";

const indexSchema=z.object({schema_version:z.string(),records:z.array(compiledRecordSchema),releases:z.array(releaseManifestSchema),latest:latestSchema.nullable()});
const INDEX=indexSchema.parse(generated);

/** The years the observed records span, for the full timeline on /records. */
export const RECORD_YEARS={from:2016,to:2026} as const;
/** On the /records timeline, the years before 2024 hold few records, so they are drawn narrower. */
export const RECORD_TIMELINE_SPLIT={year:2024,share:.35} as const;
/** The recent years the home page charts month by month. */
export const RECENT_RECORD_YEARS={from:2024,to:2026} as const;

export function allVersions():readonly CompiledRecord[]{ return INDEX.records; }

/** Newest version of every record, sorted newest first with scenarios last. */
export function latestRecords():CompiledRecord[]{
  const latest=new Map<string,CompiledRecord>();
  for(const item of INDEX.records){
    const current=latest.get(item.record.id);
    if(!current||item.record.revisions.version>current.record.revisions.version)latest.set(item.record.id,item);
  }
  return [...latest.values()].sort(compareRecords);
}

export function compareRecords(a:CompiledRecord,b:CompiledRecord):number{
  const scenario=(item:CompiledRecord)=>item.record.status==="scenario-2045"?1:0;
  return scenario(a)-scenario(b)||b.record.occurred_at.localeCompare(a.record.occurred_at)||a.record.id.localeCompare(b.record.id);
}

export function versionsOf(id:string):CompiledRecord[]{
  return INDEX.records.filter((item)=>item.record.id===id).sort((a,b)=>a.record.revisions.version-b.record.revisions.version);
}

export function getRecord(id:string,version?:number):CompiledRecord|undefined{
  const versions=versionsOf(id);
  return version===undefined?versions.at(-1):versions.find((item)=>item.record.revisions.version===version);
}

export interface RecordFilters{q?:string;class?:string;mode?:string;domain?:string;tier?:string;era?:string;status?:string}
export const FILTER_KEYS=["class","mode","domain","tier","era","status"] as const;

export function parseRecordFilters(params:Record<string,string|string[]|undefined>):RecordFilters{
  const one=(key:string)=>{const value=params[key];const text=Array.isArray(value)?value[0]:value;return text&&text.length<=80?text:undefined;};
  return {q:one("q"),class:one("class"),mode:one("mode"),domain:one("domain"),tier:one("tier"),era:one("era"),status:one("status")};
}

export function matchesFilters(record:FrontierRecord,filters:RecordFilters):boolean{
  if(filters.class&&record.system.class!==filters.class)return false;
  if(filters.mode&&!record.taxonomy.modes.includes(filters.mode))return false;
  if(filters.domain&&!record.taxonomy.domains.includes(filters.domain))return false;
  if(filters.tier&&record.taxonomy.severity_tier!==filters.tier)return false;
  if(filters.era&&record.taxonomy.era_tag!==filters.era)return false;
  if(filters.status&&record.status!==filters.status)return false;
  if(filters.q){
    const haystack=[record.id,record.title,record.summary,record.system.identifier,...record.taxonomy.modes,...record.taxonomy.domains].join(" ").toLowerCase();
    if(!filters.q.toLowerCase().split(/\s+/).filter(Boolean).every((term)=>haystack.includes(term)))return false;
  }
  return true;
}

export function filterRecords(items:readonly CompiledRecord[],filters:RecordFilters):CompiledRecord[]{
  return items.filter((item)=>matchesFilters(item.record,filters));
}

/** Values present in the data for one filter dimension, with counts. */
export function facet(items:readonly CompiledRecord[],key:(typeof FILTER_KEYS)[number]):Array<{value:string;count:number}>{
  const counts=new Map<string,number>();
  const values=(record:FrontierRecord):string[]=>{
    switch(key){
      case "class":return [record.system.class];
      case "mode":return record.taxonomy.modes;
      case "domain":return record.taxonomy.domains;
      case "tier":return [record.taxonomy.severity_tier];
      case "era":return [record.taxonomy.era_tag];
      case "status":return [record.status];
    }
  };
  for(const item of items)for(const value of values(item.record))counts.set(value,(counts.get(value)??0)+1);
  return [...counts].map(([value,count])=>({value,count})).sort((a,b)=>b.count-a.count||a.value.localeCompare(b.value));
}

export function releases():readonly ReleaseManifest[]{ return INDEX.releases; }
export function latestRelease():ReleaseManifest|undefined{ return INDEX.releases[0]; }
export function getRelease(quarter:string):ReleaseManifest|undefined{ return INDEX.releases.find((release)=>release.quarter===quarter); }
export function releasesContaining(id:string):ReleaseManifest[]{ return INDEX.releases.filter((release)=>release.records.some((entry)=>entry.id===id)); }

/** Pointer to the newest frozen release, or null before the first freeze. */
export function latestPointer():LatestPointer|null{ return INDEX.latest; }

/**
 * Records per month across whole calendar years, for a small strip chart. Months come from each record's
 * occurred_at ("YYYY-MM" or "YYYY-MM-DD"); records outside the years are left out, and months with no
 * record are kept at zero so the strip never implies a quiet month was missing data.
 */
export function recordsByMonth(items:readonly CompiledRecord[],fromYear:number,toYear:number):Array<{month:string;count:number}>{
  if(toYear<fromYear) throw new Error("toYear must not be before fromYear");
  const months:Array<{month:string;count:number}>=[];
  for(let year=fromYear;year<=toYear;year++) for(let m=1;m<=12;m++) months.push({month:`${year}-${String(m).padStart(2,"0")}`,count:0});
  const byKey=new Map(months.map((entry)=>[entry.month,entry]));
  for(const item of items){ const entry=byKey.get(item.record.occurred_at.slice(0,7)); if(entry) entry.count++; }
  return months;
}
