// Named trackers on the home board. Each follows everything, whole groups, single names or a mix, and shows as a
// share ring or a list of names with their newest headline. The default pair is the main Tracker (everything, as
// a ring) and My tracker (a starter list, as a list); both come from the older single-tracker and watchlist
// cookies when a visitor had set those. Pure functions only, so parsing and migration are unit-tested.

import {MAX_ASSETS,assetKey,cleanAssets,isAssetPick,parseAssetPick} from "@/lib/markets/assets";
import {ENTITIES} from "./entities";
import {parseTrackerFocus} from "./tracker-focus";
import {MAX_PICKS,MAX_TRACKERS,MAX_TRACKER_NAME,MAX_TRACKERS_VALUE,type Tracker,type TrackerView} from "./trackers-cookie";
import {STARTER_WATCHLIST,parseWatchlist} from "./watchlist";

export * from "./trackers-cookie";

const ID=/^[a-z0-9]{1,10}$/;
const KNOWN=new Set(ENTITIES.map((entity)=>entity.slug));

const cleanName=(raw:string)=>{
  let name="";
  try{name=decodeURIComponent(raw);}catch{return "";}
  return name.replace(/[\u0000-\u001f\u007f]/g,"").replace(/\s+/g," ").trim().slice(0,MAX_TRACKER_NAME);
};

/** The cookie's trackers, or null when there is no usable cookie (then the defaults apply). "none" is an empty,
 *  chosen list. Unknown picks, bad ids, duplicate ids and empty names are dropped. */
export function parseTrackers(raw:string|undefined|null):Tracker[]|null{
  if(raw==="none")return [];
  if(!raw||raw.length>MAX_TRACKERS_VALUE)return null;
  const out:Tracker[]=[];
  for(const part of raw.split("|")){
    if(out.length>=MAX_TRACKERS)break;
    const [id="",view="",name="",picks=""]=part.split("~");
    if(!ID.test(id)||out.some((t)=>t.id===id))continue;
    const title=cleanName(name);
    if(!title)continue;
    const parts=picks.split(".");
    const focus=parseTrackerFocus(parts.filter((part)=>!isAssetPick(part)).join("."));
    const assets=cleanAssets(parts.filter(isAssetPick).map(parseAssetPick).filter((a)=>a!==null).map(assetKey)).slice(0,MAX_ASSETS);
    out.push({id,name:title,view:view==="list"||view==="prices"?view:"ring",picks:{groups:focus.groups,slugs:focus.slugs.slice(0,MAX_PICKS),...(assets.length?{assets}:{})}});
  }
  return out.length?out:null;
}

/** The trackers to show: the cookie's when set, otherwise the defaults built from the older cookies. */
export function resolveTrackers(trackersRaw:string|undefined|null,legacy:{watch?:string|null;focus?:string|null}={}):Tracker[]{
  const saved=parseTrackers(trackersRaw);
  if(saved)return saved;
  const main=parseTrackerFocus(legacy.focus);
  const watch=parseWatchlist(legacy.watch,KNOWN);
  return [
    {id:"all",name:"Tracker",view:"ring",picks:{groups:main.groups,slugs:main.slugs}},
    {id:"mine",name:"My tracker",view:"list",picks:{groups:[],slugs:watch.starter?STARTER_WATCHLIST.filter((slug)=>KNOWN.has(slug)):watch.slugs}},
  ];
}

/** True for the starter list: the default My tracker before the visitor chose anything. */
export const isStarter=(tracker:Tracker,trackersRaw:string|undefined|null,watchRaw:string|undefined|null)=>
  tracker.id==="mine"&&parseTrackers(trackersRaw)===null&&parseWatchlist(watchRaw,KNOWN).starter;

export const viewLabel=(view:TrackerView)=>view==="ring"?"Overview":view==="list"?"List":"Prices";
