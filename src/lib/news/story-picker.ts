// The daily "In focus" job's first step: group the last two days of stored headlines into stories and rank them by
// how many different publishers covered each. Plain counting, no model calls, so it is free and testable. A story
// covered by several independent publishers is a better candidate than one outlet's scoop or a viral post, and the
// count is also the first test of the sourcing bar (two independent publishers). Pure.

import {splitHeadline} from "@/lib/headline";

export interface PickerHeadline{id:string;title:string;sourceName:string;url:string;publishedAt:string}

export interface StoryCluster{
  /** A stable key for the story: its rarest shared words, sorted, so the same story keeps its key across runs. */
  key:string;
  /** The words the headlines share. */
  terms:string[];
  /** One headline per publisher, newest first. */
  headlines:{title:string;publisher:string;url:string;publishedAt:string}[];
  publishers:number;
  latest:string;
}

export const PICKER_RULES={
  /** A story needs this many different publishers to be a candidate. */
  minPublishers:3,
  /** Only a headline's first few distinctive words (alphabetically) form pairs, which bounds the work per headline. */
  wordsPerHeadline:12,
  /** A word in more than this share of the window's headlines (and in more than 8) is too common to mark a story ("AI"). */
  maxTermShare:0.04,
  headlinesPerStory:8,
};

const STOP=new Set(("the a an and or but of to in on at for with by from as is are was were be been it its this that these those "
  +"new says say said will would could can may might how why what who when where which after before over into about than more most "
  +"just now amid its their his her they them you your our we not no yes all any some one two three first last year years week "
  +"today report reports reportedly could inside behind against under ahead back out up down off via per vs").split(" "));

/** The distinctive words of one headline: lower-cased, without the publisher suffix, stop words or short words. */
export function headlineTerms(title:string,sourceName:string):Set<string>{
  const {headline}=splitHeadline(title,sourceName);
  return new Set(headline.toLowerCase().normalize("NFKD").replace(/[’']s\b/g,"").split(/[^\p{L}\p{N}.-]+/u)
    .map((word)=>word.replace(/^[.-]+|[.-]+$/g,""))
    .filter((word)=>word.length>=3&&!STOP.has(word)&&!/^\d{1,2}$/.test(word)));
}

/**
 * Stories in the headlines, most-covered first. A story is a pair of distinctive words that several publishers use
 * together ("nvidia" and "nemotron"): words in only one headline say nothing, and words common across the window
 * ("AI") would join unrelated stories, so only words in between count. Pairs are taken most-covered first and each
 * headline joins one story only, so stories never chain into each other through shared words; a pair whose headlines
 * mostly belong to a story already is that same story, seen through other words. Stories under `minPublishers`
 * publishers are left out.
 */
export function storyClusters(rows:readonly PickerHeadline[],rules=PICKER_RULES):StoryCluster[]{
  if(!rows.length)return [];
  const terms=rows.map((row)=>headlineTerms(row.title,row.sourceName));
  const counts=new Map<string,number>();
  for(const set of terms)for(const word of set)counts.set(word,(counts.get(word)??0)+1);
  const ceiling=Math.max(8,Math.floor(rows.length*rules.maxTermShare));
  const distinctive=terms.map((set)=>[...set].filter((word)=>{const n=counts.get(word)??0;return n>=2&&n<=ceiling;}).toSorted().slice(0,rules.wordsPerHeadline));
  const split=rows.map((row)=>{const {headline,publisher}=splitHeadline(row.title,row.sourceName);return {headline,publisher:(publisher||row.sourceName).trim()};});
  const publishers=(members:Iterable<number>)=>new Set([...members].map((i)=>split[i].publisher.toLowerCase())).size;
  const pairs=new Map<string,number[]>();
  distinctive.forEach((words,index)=>{
    for(let a=0;a<words.length;a++)for(let b=a+1;b<words.length;b++){
      const key=`${words[a]} ${words[b]}`;
      const members=pairs.get(key);
      if(members)members.push(index);else pairs.set(key,[index]);
    }
  });
  const ranked=[...pairs].map(([pair,members])=>({pair,members,publishers:publishers(members)}))
    .filter((p)=>p.publishers>=rules.minPublishers)
    .sort((a,b)=>b.publishers-a.publishers||a.pair.localeCompare(b.pair));
  const owner=new Map<number,number>();
  const groups:{pairs:string[];members:Set<number>}[]=[];
  for(const {pair,members} of ranked){
    const overlap=new Map<number,number>();
    for(const i of members){const g=owner.get(i);if(g!==undefined)overlap.set(g,(overlap.get(g)??0)+1);}
    const [best,shared]=[...overlap].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0]??[-1,0];
    if(best>=0&&shared*2>=members.length){
      for(const i of members)if(!owner.has(i)){owner.set(i,best);groups[best].members.add(i);}
      groups[best].pairs.push(pair);
      continue;
    }
    const free=members.filter((i)=>!owner.has(i));
    if(publishers(free)<rules.minPublishers)continue;
    for(const i of free)owner.set(i,groups.length);
    groups.push({pairs:[pair],members:new Set(free)});
  }
  return groups.map(({pairs:found,members})=>{
    const byPublisher=new Map<string,StoryCluster["headlines"][number]>();
    for(const index of [...members].toSorted((a,b)=>rows[b].publishedAt.localeCompare(rows[a].publishedAt))){
      const {headline,publisher}=split[index];
      if(!byPublisher.has(publisher.toLowerCase()))byPublisher.set(publisher.toLowerCase(),{title:headline,publisher,url:rows[index].url,publishedAt:rows[index].publishedAt});
    }
    const words=[...new Set(found.flatMap((pair)=>pair.split(" ")))].slice(0,6);
    const headlines=[...byPublisher.values()].slice(0,rules.headlinesPerStory);
    return {key:found[0].split(" ").join("-"),terms:words,headlines,publishers:byPublisher.size,latest:headlines[0].publishedAt};
  }).sort((a,b)=>b.publishers-a.publishers||b.latest.localeCompare(a.latest));
}

/** Stories not already drafted in recent days, and not already the subject of a live spotlight (two or more of
 *  its headlines match that spotlight's own headline pattern). */
export function uncoveredClusters(clusters:readonly StoryCluster[],draftedKeys:ReadonlySet<string>,spotlights:readonly {headline:RegExp;noise?:RegExp}[]):StoryCluster[]{
  return clusters.filter((cluster)=>!draftedKeys.has(cluster.key)&&!spotlights.some((spotlight)=>
    cluster.headlines.filter((h)=>spotlight.headline.test(h.title)&&!spotlight.noise?.test(h.title)).length>=2));
}
