import {isThreatCategory,NEWS_DOMAINS,THREAT_CATEGORIES,type NewsDomain,type ThreatCategory} from "./taxonomy";
import {splitHeadline} from "@/lib/headline";

/**
 * The news desk's broad categories. Each is built from the tags the classifier already gives every story: its areas
 * (domains) and its threat types. A story belongs to every category one of its tags maps to. Nothing is guessed:
 * a story with no tags belongs to none, and shows only under "All".
 */
export const NEWS_TOPICS=[
  {key:"ai-industry",label:"AI industry",domains:["ai_industry"],threats:[]},
  {key:"big-tech",label:"Big tech",domains:["big_tech"],threats:["power_concentration"]},
  {key:"tech",label:"Tech",domains:["tech"],threats:[]},
  {key:"security",label:"Security & privacy",domains:["security"],threats:["cyber_systems","surveillance_tracking"]},
  {key:"ai-safety",label:"AI safety",domains:[],threats:["safety_control"]},
  {key:"misinformation",label:"Deepfakes & misinformation",domains:[],threats:["misinformation"]},
  {key:"economy",label:"Jobs & economy",domains:["finance_economy"],threats:["labor_displacement"]},
  {key:"policy",label:"Policy",domains:["government_policy"],threats:[]},
  {key:"arts",label:"Arts",domains:["arts_creative"],threats:["creative_ip"]},
  {key:"health",label:"Health & harm",domains:["health"],threats:["physical_harm"]},
] as const satisfies readonly {key:string;label:string;domains:readonly NewsDomain[];threats:readonly ThreatCategory[]}[];
export type NewsTopic=(typeof NEWS_TOPICS)[number];
export type NewsTopicKey=NewsTopic["key"];

/** How the stories after the lead are ordered. Newest and highest risk are one list; category and publisher group it. */
export const DESK_SORTS=["newest","risk","category","publisher"] as const;
export type DeskSort=(typeof DESK_SORTS)[number];
export const DESK_SORT_LABELS:Record<DeskSort,string>={newest:"Newest",risk:"Highest risk",category:"Category",publisher:"Publisher"};

export interface DeskFilters {
  topic:NewsTopicKey|null;
  sort:DeskSort;
}

interface DeskRowLike {
  publishedAt:string;
  classification:null|{status:string;relevant:boolean|null;domains:string[];signals:{category:string;severity:number}[]};
}

const topicByKey=new Map<string,NewsTopic>(NEWS_TOPICS.map((topic)=>[topic.key,topic]));
const topicOfDomain=(domain:string)=>NEWS_TOPICS.find((topic)=>(topic.domains as readonly string[]).includes(domain));
const topicOfThreat=(category:string)=>NEWS_TOPICS.find((topic)=>(topic.threats as readonly string[]).includes(category));

/** Reads the filters from the URL. Older links (?category=cyber_systems, ?domain=security) open the category that holds them. */
export function parseDeskFilters(params:Record<string,string|string[]|undefined>):DeskFilters{
  const first=(value:string|string[]|undefined)=>Array.isArray(value)?value[0]:value;
  const topic=first(params.topic);
  const legacyCategory=first(params.category);
  const legacyDomain=first(params.domain);
  const sort=first(params.sort);
  const chosen=topicByKey.get(topic??"")
    ??(isThreatCategory(legacyCategory)?topicOfThreat(legacyCategory):undefined)
    ??((NEWS_DOMAINS as readonly string[]).includes(legacyDomain??"")?topicOfDomain(legacyDomain!):undefined);
  return {
    topic:chosen?.key??null,
    sort:(DESK_SORTS as readonly string[]).includes(sort??"")?sort as DeskSort:"newest",
  };
}

export function maxSeverity(row:DeskRowLike):number{
  return Math.max(0,...(row.classification?.signals??[]).map((signal)=>signal.severity));
}

/** Every category a story belongs to, in the order of NEWS_TOPICS. Its first threat type's category comes first. */
export function storyTopics(row:DeskRowLike):NewsTopic[]{
  const classification=row.classification;
  if(classification?.status!=="classified")return [];
  const primary=classification.signals.map((signal)=>topicOfThreat(signal.category)).find(Boolean);
  const all=new Set<NewsTopic>();
  for(const signal of classification.signals){const topic=topicOfThreat(signal.category);if(topic)all.add(topic);}
  for(const domain of classification.domains){const topic=topicOfDomain(domain);if(topic)all.add(topic);}
  const ordered=NEWS_TOPICS.filter((topic)=>all.has(topic));
  return primary?[primary,...ordered.filter((topic)=>topic!==primary)]:ordered;
}

export function filterDeskRows<Row extends DeskRowLike>(rows:readonly Row[],filters:DeskFilters):Row[]{
  if(!filters.topic)return [...rows];
  return rows.filter((row)=>storyTopics(row).some((topic)=>topic.key===filters.topic));
}

/** How many stories each category holds, for the counts beside the category chips. */
export function countTopics(rows:readonly DeskRowLike[]):Record<NewsTopicKey,number>{
  const counts=Object.fromEntries(NEWS_TOPICS.map((topic)=>[topic.key,0])) as Record<NewsTopicKey,number>;
  for(const row of rows)for(const topic of storyTopics(row))counts[topic.key]++;
  return counts;
}

export function deskQuery(filters:DeskFilters,change:Partial<DeskFilters>):string{
  const next={...filters,...change};
  const params=new URLSearchParams();
  if(next.topic)params.set("topic",next.topic);
  if(next.sort!=="newest")params.set("sort",next.sort);
  const query=params.toString();
  return query?`?${query}`:"";
}

interface SortableRow extends DeskRowLike {title:string;sourceName:string}
const publisherOf=(row:SortableRow)=>splitHeadline(row.title,row.sourceName).publisher;
const newestFirst=(a:DeskRowLike,b:DeskRowLike)=>b.publishedAt.localeCompare(a.publishedAt);
const UNSORTED=NEWS_TOPICS.length;
const topicOrder=(row:DeskRowLike)=>{const topic=storyTopics(row)[0];return topic?NEWS_TOPICS.indexOf(topic):UNSORTED;};

/** Orders stories for the chosen sort. Ties, and every story within a group, stay newest first. */
export function sortDeskRows<Row extends SortableRow>(rows:readonly Row[],sort:DeskSort):Row[]{
  const sorted=[...rows].sort(newestFirst);
  if(sort==="risk")return sorted.sort((a,b)=>maxSeverity(b)-maxSeverity(a)||newestFirst(a,b));
  if(sort==="category")return sorted.sort((a,b)=>topicOrder(a)-topicOrder(b)||newestFirst(a,b));
  if(sort==="publisher")return sorted.sort((a,b)=>publisherOf(a).localeCompare(publisherOf(b),"en",{sensitivity:"base"})||newestFirst(a,b));
  return sorted;
}

/**
 * Splits sorted stories into headed groups for the category and publisher sorts; the others are one unheaded list.
 * Grouped by category, a story sits under its first category only, so it appears once.
 */
export function groupDeskRows<Row extends SortableRow>(rows:readonly Row[],sort:DeskSort):Array<{key:string;label:string|null;stories:Row[]}>{
  if(sort!=="category"&&sort!=="publisher")return rows.length?[{key:"all",label:null,stories:[...rows]}]:[];
  const groups=new Map<string,{key:string;label:string|null;stories:Row[]}>();
  for(const row of rows){
    const topic=storyTopics(row)[0];
    const {key,label}=sort==="category"?(topic?{key:topic.key,label:topic.label}:{key:"untagged",label:"Not yet tagged"}):{key:publisherOf(row).toLowerCase(),label:publisherOf(row)};
    if(!groups.has(key))groups.set(key,{key,label,stories:[]});
    groups.get(key)!.stories.push(row);
  }
  return [...groups.values()];
}

/** Every threat type and area maps to exactly one category (except "other"), so no tag is left out. Checked in tests. */
export const TOPIC_COVERAGE={threats:THREAT_CATEGORIES,domains:NEWS_DOMAINS.filter((domain)=>domain!=="other")};

export interface DayVolume {
  /** The UTC calendar day, YYYY-MM-DD. */
  day:string;
  /** Stories published that day. */
  total:number;
  /** Of those, stories with at least one high-severity threat signal (severity 3 or 4). */
  severe:number;
  /** True for the current UTC day, which is still filling. */
  partial:boolean;
}

/**
 * Stories per UTC day for the `days` calendar days ending on `now`'s day, oldest first, with how many carry a
 * high-severity signal. Days with no stories are kept as zeroes; stories outside the range are not counted.
 */
export function dailyVolume(rows:readonly DeskRowLike[],now:Date,days=7):DayVolume[]{
  const today=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());
  const out:DayVolume[]=Array.from({length:days},(_,i)=>({day:new Date(today-(days-1-i)*86_400_000).toISOString().slice(0,10),total:0,severe:0,partial:i===days-1}));
  const index=new Map(out.map((entry,i)=>[entry.day,i]));
  for(const row of rows){
    const i=index.get(row.publishedAt.slice(0,10));
    if(i===undefined)continue;
    out[i].total++;
    if(maxSeverity(row)>=3)out[i].severe++;
  }
  return out;
}

/** How far behind the newest story a photo story may be and still lead the desk. */
export const LEAD_PHOTO_WINDOW_MS=36*3_600_000;

export interface DeskFront<Row> {
  /** The story set large at the front: the newest story with a publisher photo from the last 36 hours, else the newest. */
  lead:Row|null;
  /** False when a newer story without a photo was passed over for the lead, so the page can say so. */
  leadIsNewest:boolean;
  /** The next photo story in the same window, shown in the header. */
  feature:Row|null;
  /** The newest of the remaining stories, listed beside the lead. */
  next:Row[];
  /** Everything else, still newest first. */
  rest:Row[];
}

/**
 * Lays out the front of the desk from stories already sorted newest first. Publisher photos are rare, so the lead
 * goes to the newest story that has one, but only if it is within LEAD_PHOTO_WINDOW_MS of the newest story; older
 * photo stories never jump the queue. Each story appears in exactly one place.
 */
export function deskFront<Row extends DeskRowLike>(newest:readonly Row[],hasPhoto:(row:Row)=>boolean,justIn=3,photoLeads=true):DeskFront<Row>{
  const top=newest[0];
  if(!top)return {lead:null,leadIsNewest:true,feature:null,next:[],rest:[]};
  const cutoff=Date.parse(top.publishedAt)-LEAD_PHOTO_WINDOW_MS;
  const photos=newest.filter((row)=>hasPhoto(row)&&Date.parse(row.publishedAt)>=cutoff);
  // With photoLeads off, the newest story always leads and the newest recent photo story after it is the feature.
  const [first=null,second=null]=photoLeads?photos:[top,photos.find((row)=>row!==top)??null];
  const lead=first??top;
  const remaining=newest.filter((row)=>row!==lead&&row!==second);
  return {lead,leadIsNewest:lead===top,feature:second,next:remaining.slice(0,justIn),rest:remaining.slice(justIn)};
}

/** Hosts whose story links point at the aggregator, not the article: no photo or summary can be read from them. */
const AGGREGATOR_LINK=/(^|\.)(news\.google\.com|news\.yahoo\.com|msn\.com|bing\.com)$/i;

/** True when the story's link is an aggregator's (Google News and the like), so the desk has only its headline. */
export function isHeadlineOnly(row:{url:string}):boolean{
  try{return AGGREGATOR_LINK.test(new URL(row.url).hostname);}catch{return false;}
}

/**
 * Splits the desk: stories linked straight to the publisher, which can carry a photo and a summary, become the cards;
 * headline-only stories found through an aggregator go in a compact list. Order within each part is kept.
 */
export function splitDeskRows<Row extends {url:string}>(rows:readonly Row[]):{full:Row[];headlines:Row[]}{
  const full:Row[]=[],headlines:Row[]=[];
  for(const row of rows)(isHeadlineOnly(row)?headlines:full).push(row);
  return {full,headlines};
}

/** Pages needed to show both the cards and the headline list, each at its own page size. */
export function deskPages(cards:number,cardsPerPage:number,headlines:number,headlinesPerPage:number):number{
  return Math.max(1,Math.ceil(cards/cardsPerPage),Math.ceil(headlines/headlinesPerPage));
}
