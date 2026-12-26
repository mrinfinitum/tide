// What a tracker follows: everything (the default), whole groups, chosen names, or a mix, written as "@group" and
// entity slugs. The same format is used inside the trackers cookie (trackers.ts) and by the older single-tracker
// cookie, which is read only to carry a visitor's choice over. Pure functions only, so the selection and the
// ring shares are unit-tested.

import {ENTITIES,ENTITY_GROUPS,groupHue,groupMentionTotals,type EntityActivity} from "./entities";

import {MAX_FOCUS} from "./tracker-focus-cookie";
export {MAX_FOCUS,TRACKER_FOCUS_COOKIE} from "./tracker-focus-cookie";
/** Names shown separately in a single-group ring; the rest are folded into one "Other" share. */
export const RING_NAMES=6;

/** groups: whole groups followed; slugs: single names followed. Both empty means everything. */
export interface TrackerFocus{groups:string[];slugs:string[]}

const SLUG=/^[a-z0-9-]+$/;
const GROUP_KEYS=new Set<string>(ENTITY_GROUPS.map((group)=>group.key));
const ENTITY_SLUGS=new Set(ENTITIES.map((entity)=>entity.slug));

/** "@models.openai.elon-musk" -> {groups:["models"],slugs:["openai","elon-musk"]}. Unknown or repeated items are
 *  dropped, at most MAX_FOCUS kept; a name inside a followed group is redundant and dropped too. */
export function parseTrackerFocus(raw:string|undefined|null):TrackerFocus{
  const focus:TrackerFocus={groups:[],slugs:[]};
  if(!raw||raw.length>600)return focus;
  for(const part of raw.split(".")){
    if(focus.groups.length+focus.slugs.length>=MAX_FOCUS)break;
    if(part.startsWith("@")){const key=part.slice(1);if(GROUP_KEYS.has(key)&&!focus.groups.includes(key))focus.groups.push(key);}
    else if(SLUG.test(part)&&ENTITY_SLUGS.has(part)&&!focus.slugs.includes(part))focus.slugs.push(part);
  }
  const inGroup=new Set(ENTITIES.filter((entity)=>focus.groups.includes(entity.group)).map((entity)=>entity.slug));
  focus.slugs=focus.slugs.filter((slug)=>!inGroup.has(slug));
  return focus;
}

/** The cookie value; "" means everything (the cookie is then removed). */
export function serializeTrackerFocus(focus:TrackerFocus):string{
  const clean=parseTrackerFocus([...focus.groups.map((key)=>`@${key}`),...focus.slugs].join("."));
  return [...clean.groups.map((key)=>`@${key}`),...clean.slugs].join(".");
}

export const followsEverything=(focus:TrackerFocus)=>focus.groups.length===0&&focus.slugs.length===0;

/** The activity of the names the focus covers, in definition order. */
export function focusedActivity(activity:readonly EntityActivity[],focus:TrackerFocus):EntityActivity[]{
  if(followsEverything(focus))return [...activity];
  return activity.filter((item)=>focus.groups.includes(item.entity.group)||focus.slugs.includes(item.entity.slug));
}

export interface FocusShare{key:string;title:string;total:number;hue:string}

/**
 * The ring for the tile. Across two or more groups it splits mentions by group, as on the tracker page. When
 * everything followed sits in one group, it splits by name instead (the top RING_NAMES, then "Other"), each name
 * keeping one hue wherever it appears. Shares with no mentions are left out.
 */
export function focusRing(activity:readonly EntityActivity[],focus:TrackerFocus):{by:"group"|"name";shares:FocusShare[]}{
  const items=focusedActivity(activity,focus);
  const groups=new Set(items.map((item)=>item.entity.group));
  if(followsEverything(focus)||groups.size!==1){
    return {by:"group",shares:groupMentionTotals(items).filter((share)=>share.total>0).map((share)=>({...share,hue:groupHue(share.key)}))};
  }
  const ranked=items.filter((item)=>item.count>0).map((item)=>({item,order:ENTITIES.findIndex((entity)=>entity.slug===item.entity.slug)}))
    .sort((a,b)=>b.item.count-a.item.count||a.order-b.order);
  const shown=ranked.slice(0,RING_NAMES).sort((a,b)=>a.order-b.order);
  const rest=ranked.slice(RING_NAMES).reduce((sum,{item})=>sum+item.count,0);
  const shares:FocusShare[]=shown.map(({item,order})=>({key:item.entity.slug,title:item.entity.name,total:item.count,hue:`hue-${(order%5)+1}`}));
  if(rest>0)shares.push({key:"other",title:"Other names",total:rest,hue:groupHue([...groups][0])});
  return {by:"name",shares};
}
