// Account preferences: the account keeps a copy of the same small cookie values the site already renders
// from. Cookies stay the source the pages read, so signed-out visitors and page renders never touch the
// database. Pure functions only (no server or browser APIs), so the merge rules are unit-tested.

import {z} from "zod";
import {ENTITIES,ENTITY_GROUPS} from "@/lib/frontier/entities";
import {parseTrackerFocus,serializeTrackerFocus} from "@/lib/frontier/tracker-focus";
import {parseTrackerOrder,serializeTrackerOrder} from "@/lib/frontier/tracker-order";
import {parseWatchlist,serializeWatchlist} from "@/lib/frontier/watchlist";
import {parseBoard,serializeBoard} from "@/lib/frontier/widgets";
import {PREFERENCE_COOKIES,PREFERENCE_FIELDS,type PreferenceField} from "./fields";

export {PREFERENCE_COOKIES,PREFERENCE_FIELDS,PREFERENCE_LABELS,THEME_COOKIE,type PreferenceField} from "./fields";

/** A kept value. null means "back to the site default" (the cookie is removed). */
export type StoredPreference={value:string|null;at:string};
export type StoredPreferences=Partial<Record<PreferenceField,StoredPreference>>;

const MAX_VALUE=600;
const storedSchema=z.object({value:z.string().max(MAX_VALUE).nullable(),at:z.iso.datetime({offset:true})});
const storedPreferencesSchema=z.object(Object.fromEntries(PREFERENCE_FIELDS.map((field)=>[field,storedSchema.optional()])) as Record<PreferenceField,z.ZodOptional<typeof storedSchema>>);

const KNOWN_WATCH=new Set(ENTITIES.map((entity)=>entity.slug));
const KNOWN_TRACKER=Object.fromEntries(ENTITY_GROUPS.map((group)=>[group.key,ENTITIES.filter((entity)=>entity.group===group.key).map((entity)=>entity.slug)]));

/**
 * Checks and canonicalises one value with the same parsers the pages use. Returns undefined when the value is
 * not acceptable, null for "site default", or the canonical cookie value.
 */
export function normalizePreference(field:PreferenceField,raw:string|null|undefined):string|null|undefined{
  if(raw===null)return null;
  if(typeof raw!=="string"||raw.length>MAX_VALUE)return undefined;
  switch(field){
    case "board":return raw===""?null:serializeBoard(parseBoard(raw));
    case "watch":{
      if(raw==="")return null;
      const list=parseWatchlist(raw,KNOWN_WATCH);
      return list.starter?(raw==="none"?"none":undefined):serializeWatchlist(list.slugs);
    }
    case "tracker":return raw===""?null:serializeTrackerOrder(parseTrackerOrder(raw,KNOWN_TRACKER))||null;
    case "focus":return raw===""?null:serializeTrackerFocus(parseTrackerFocus(raw))||null;
    case "theme":return raw===""?null:raw==="light"||raw==="dark"?raw:undefined;
  }
}

/** Reads the stored JSON, dropping anything that no longer validates (for example a renamed widget). */
export function parseStoredPreferences(data:unknown):StoredPreferences{
  const parsed=storedPreferencesSchema.safeParse(data);
  if(!parsed.success)return {};
  const out:StoredPreferences={};
  for(const field of PREFERENCE_FIELDS){
    const entry=parsed.data[field];
    if(!entry)continue;
    const value=normalizePreference(field,entry.value);
    if(value!==undefined)out[field]={value,at:entry.at};
  }
  return out;
}

/** The browser's own choices, read from its cookies. A missing cookie is not a choice. */
export function browserPreferences(readCookie:(name:string)=>string|undefined):Partial<Record<PreferenceField,string>>{
  const out:Partial<Record<PreferenceField,string>>={};
  for(const field of PREFERENCE_FIELDS){
    const raw=readCookie(PREFERENCE_COOKIES[field]);
    if(raw===undefined||raw==="")continue;
    const value=normalizePreference(field,raw);
    if(typeof value==="string")out[field]=value;
  }
  return out;
}

export type MergeResult={
  /** What the account keeps after the merge. */
  account:StoredPreferences;
  /** True when the account gained values from this browser and must be saved. */
  accountChanged:boolean;
  /** Cookies to write into this browser (null removes the cookie). */
  cookies:Partial<Record<PreferenceField,string|null>>;
  /** Fields where this browser had its own choice and the account's value was used instead. */
  replaced:Partial<Record<PreferenceField,string>>;
};

/**
 * Field by field: a value the account already keeps wins and is written into this browser; a field the account
 * has never kept takes this browser's choice. Nothing the browser chose is lost silently: replaced choices are
 * returned so the page can offer to keep them instead.
 */
export function mergePreferences(account:StoredPreferences,browser:Partial<Record<PreferenceField,string>>,nowIso:string):MergeResult{
  const next:StoredPreferences={...account};
  const cookies:MergeResult["cookies"]={};
  const replaced:MergeResult["replaced"]={};
  let accountChanged=false;
  for(const field of PREFERENCE_FIELDS){
    const kept=account[field];
    const local=browser[field];
    if(kept){
      cookies[field]=kept.value;
      if(local!==undefined&&local!==kept.value)replaced[field]=local;
    }else if(local!==undefined){
      next[field]={value:local,at:nowIso};
      accountChanged=true;
    }
  }
  return {account:next,accountChanged,cookies,replaced};
}

/** Applies one change; the newest change to a field wins. */
export function applyPreference(account:StoredPreferences,field:PreferenceField,value:string|null,nowIso:string):StoredPreferences{
  return {...account,[field]:{value,at:nowIso}};
}

/** The import format is the export format; only its preferences are read. */
export const importSchema=z.object({preferences:z.record(z.string(),z.unknown())});
