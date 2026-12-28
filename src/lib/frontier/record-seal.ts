// What the record page's seal draws, read straight from the record: the version's sha256 digest digit by digit, the
// harm level on each axis, and the severity tier. Nothing is scored or estimated here.
import {SEVERITY_TIERS,type FrontierRecord,type HarmLevel} from "@/lib/schema";

export const HARM_AXES=[["physical","Physical"],["economic","Economic"],["legal_regulatory","Legal & regulatory"],["provenance_integrity","Provenance integrity"]] as const;
export type HarmAxis=(typeof HARM_AXES)[number][0];

/** Filled steps on the three-step harm scale; "unknown" has none and is drawn as not assessed. */
export const HARM_STEPS:Record<HarmLevel,number>={none:0,limited:1,material:2,severe:3,unknown:0};
export const HARM_WORD:Record<HarmLevel,string>={none:"None",limited:"Limited",material:"Material",severe:"Severe",unknown:"Not assessed"};

export interface SealAxis{key:HarmAxis;label:string;level:HarmLevel;steps:number;assessed:boolean}
export interface RecordSeal{
  /** The digest's 64 hex digits as numbers 0 to 15, in order. */
  digits:number[];
  axes:SealAxis[];
  /** 0 for T0 up to 3 for T3. */
  tierIndex:number;
  /** "T1" */
  tierCode:string;
}

export function recordSeal(record:Pick<FrontierRecord,"harms"|"taxonomy">,sha256:string):RecordSeal{
  if(!/^[0-9a-f]{64}$/.test(sha256))throw new Error("Expected a 64-digit lowercase sha256 digest");
  const tier=record.taxonomy.severity_tier;
  return {
    digits:[...sha256].map((digit)=>parseInt(digit,16)),
    axes:HARM_AXES.map(([key,label])=>{const level=record.harms[key];return {key,label,level,steps:HARM_STEPS[level],assessed:level!=="unknown"};}),
    tierIndex:SEVERITY_TIERS.indexOf(tier),
    tierCode:tier.slice(0,2),
  };
}
