import {z} from "zod";
import {PLATFORMS,SERIES,type Content,type Platform} from "./content";
import {CENTRAL_TIME_ZONE} from "./rules";

// The Posted overview: one record per live (or removed) post on each platform. Pure helpers, shared by the API, the
// page and the tests.

export const POSTED_KINDS=["post","carousel","reel","story","short","reply","text"] as const;
export type PostedKind=typeof POSTED_KINDS[number];
export const KIND_NAMES:Record<PostedKind,string>={post:"Post",carousel:"Carousel",reel:"Reel",story:"Story",short:"Short",reply:"Reply",text:"Text post"};

const HOSTS:Record<Platform,RegExp>={
  instagram:/^https:\/\/(www\.)?instagram\.com\//,
  x:/^https:\/\/(www\.)?(x|twitter)\.com\//,
  facebook:/^https:\/\/(www\.|m\.)?facebook\.com\//,
  youtube:/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//,
};

/** One past post to import. posted_on is the US Central date; postedAt only when the exact time is known. */
export const importItemSchema=z.object({
  platform:z.enum(PLATFORMS),
  url:z.url({protocol:/^https$/}).max(500),
  postedOn:z.iso.date(),
  postedAt:z.iso.datetime({offset:true}).nullable().default(null),
  label:z.string().trim().min(1).max(120),
  kind:z.enum(POSTED_KINDS),
  series:z.enum(SERIES).nullable().default(null),
  caption:z.string().max(5000).nullable().default(null),
  aiLabel:z.boolean().nullable().default(null),
  mediaSha256:z.string().regex(/^[0-9a-f]{64}$/).nullable().default(null),
  removedAt:z.iso.datetime({offset:true}).nullable().default(null),
}).strict().superRefine((item,ctx)=>{
  if(!HOSTS[item.platform].test(item.url))ctx.addIssue({code:"custom",path:["url"],message:`not a ${item.platform} link`});
  if(item.postedAt&&centralDate(item.postedAt)!==item.postedOn)ctx.addIssue({code:"custom",path:["postedOn"],message:`postedAt falls on ${centralDate(item.postedAt)} in US Central`});
});
export type ImportItem=z.output<typeof importItemSchema>;

export interface PostedRecord{
  id:string;platform:Platform;url:string;postedOn:string;postedAt:string|null;label:string;kind:PostedKind;
  series:Content["series"]|null;caption:string|null;aiLabel:boolean|null;mediaSha256:string|null;
  versionId:string|null;source:"app"|"import";removedAt:string|null;
}

/** The US Central calendar date (YYYY-MM-DD) of an instant. */
export function centralDate(iso:string):string{
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA",{timeZone:CENTRAL_TIME_ZONE,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(iso));
}

/** X post ids carry their creation time (X's "snowflake" ids: milliseconds since 4 Nov 2010, in the top bits). */
const X_EPOCH_MS=BigInt("1288834974657");
export function xPostTime(url:string):string|null{
  const id=/\/status\/(\d{15,20})(?:[/?#]|$)/.exec(url)?.[1];
  if(!id)return null;
  return new Date(Number((BigInt(id)>>BigInt(22))+X_EPOCH_MS)).toISOString();
}

/**
 * When a reported post went live: the time in an X link, else the time the session gives, else null (not known). Says
 * so when that time can't be right: in the future, or before the version existed.
 */
export function reportedTime(r:{platform:Platform;url?:string;postedAt?:string;versionCreatedAt:string},now=new Date()):{ok:true;at:string|null}|{ok:false;problem:string}{
  const at=(r.platform==="x"&&r.url?xPostTime(r.url):null)??(r.postedAt?new Date(r.postedAt).toISOString():null);
  if(!at)return {ok:true,at:null};
  if(Date.parse(at)>now.getTime()+5*60_000)return {ok:false,problem:"postedAt is in the future."};
  if(Date.parse(at)<Date.parse(r.versionCreatedAt))return {ok:false,problem:"postedAt is before this version was added."};
  return {ok:true,at};
}

/** What an approved version becomes in the overview once it's live on one platform. */
export function postedFromVersion(content:Content,label:string,platform:Platform,postedAt:string):Omit<PostedRecord,"id"|"url"|"versionId"|"source"|"removedAt">{
  const kind:PostedKind=platform==="youtube"?"short":content.placement==="reel"?"reel":content.placement==="story"?"story":content.media.length>1?"carousel":"post";
  return {platform,postedOn:centralDate(postedAt),postedAt,label,kind,series:content.series,caption:content.captions[platform]??null,
    aiLabel:content.aiLabel,mediaSha256:content.media[0]?.sha256??null};
}

export interface PostedDay{date:string;byPlatform:Record<Platform,PostedRecord[]>;count:number}
export interface PostedSummary{platform:Platform;live:number;removed:number;last7:number;latest:string|null}

/** Days newest first, each with its posts per platform (newest first within a day, untimed posts last). */
export function groupByDay(records:PostedRecord[]):PostedDay[]{
  const days=new Map<string,PostedDay>();
  for(const r of records){
    const day=days.get(r.postedOn)??{date:r.postedOn,byPlatform:{instagram:[],x:[],facebook:[],youtube:[]},count:0};
    day.byPlatform[r.platform].push(r);
    day.count++;
    days.set(r.postedOn,day);
  }
  const byTime=(a:PostedRecord,b:PostedRecord)=>(b.postedAt??"").localeCompare(a.postedAt??"")||a.label.localeCompare(b.label);
  return [...days.values()].sort((a,b)=>b.date.localeCompare(a.date)).map((d)=>{
    for(const p of PLATFORMS)d.byPlatform[p].sort(byTime);
    return d;
  });
}

/** Per platform: live posts, removed posts, live posts in the 7 days up to `today` (a Central date), and the latest date. */
export function summarize(records:PostedRecord[],today:string):PostedSummary[]{
  const weekStart=new Date(`${today}T00:00:00Z`);
  weekStart.setUTCDate(weekStart.getUTCDate()-6);
  const from=weekStart.toISOString().slice(0,10);
  return PLATFORMS.map((platform)=>{
    const mine=records.filter((r)=>r.platform===platform);
    const live=mine.filter((r)=>!r.removedAt);
    return {platform,live:live.length,removed:mine.length-live.length,last7:live.filter((r)=>r.postedOn>=from&&r.postedOn<=today).length,
      latest:live.map((r)=>r.postedOn).sort().at(-1)??null};
  });
}
