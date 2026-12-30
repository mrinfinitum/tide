// The visitor's trackers, as stored in a first-party cookie. Kept apart from the entity data so browser code can
// write it cheaply; pages always read it back through parseTrackers, which drops anything unknown.
// Format: id~view~name~picks|id~view~name~picks   name is URI-encoded; picks are "@group", entity slugs, coins ("*btc")
// and stock tickers ("$AAPL", "$BRK_B"), "."-joined. Coins and tickers belong to the Prices view.

import {assetPick,parseAssetKey} from "@/lib/markets/assets";

export const TRACKERS_COOKIE="fd-trackers";
export const MAX_TRACKERS=8;
export const MAX_TRACKER_NAME=32;
export const MAX_PICKS=24;
/** Room for MAX_TRACKERS full trackers; also the account preference limit for this field. */
export const MAX_TRACKERS_VALUE=3500;

export type TrackerView="ring"|"list"|"prices";
/** assets: coin and stock keys ("coin:btc", "stock:AAPL") for the Prices view; absent when there are none. */
export interface TrackerPicks{groups:string[];slugs:string[];assets?:string[]}
export interface Tracker{id:string;name:string;view:TrackerView;picks:TrackerPicks}

/** Board tile id for a tracker. */
export const trackerTileId=(id:string):`t-${string}`=>`t-${id}`;
export const TRACKER_TILE=/^t-([a-z0-9]{1,10})$/;

const encodeName=(name:string)=>encodeURIComponent(name.trim().slice(0,MAX_TRACKER_NAME)).replace(/~/g,"%7E");

export function serializeTrackers(trackers:readonly Tracker[]):string{
  return trackers.slice(0,MAX_TRACKERS).map((t)=>[t.id,t.view,encodeName(t.name),[...t.picks.groups.map((g)=>`@${g}`),...t.picks.slugs,...(t.picks.assets??[]).map(parseAssetKey).filter((a)=>a!==null).map(assetPick)].slice(0,MAX_PICKS).join(".")].join("~")).join("|")||"none";
}

/** A short id not used by any of the trackers given. */
export function newTrackerId(existing:readonly {id:string}[],random:()=>number=Math.random):string{
  for(;;){
    const id=Math.floor(random()*36**6).toString(36).padStart(6,"0").slice(-6);
    if(!existing.some((t)=>t.id===id))return id;
  }
}
