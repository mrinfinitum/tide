// Site-wide search for the header's search box. Pure functions, safe to import in the browser: the index itself is
// built on the server (site-search-index.ts) and fetched once, the first time a visitor opens the box.

export type SearchKind="Page"|"Record"|"Scenario"|"Tracker"|"Article"|"Writer";

export interface SearchItem{
  /** What it is, shown as a small label beside the result. */
  kind:SearchKind;
  title:string;
  /** One short line under the title. */
  sub:string;
  href:string;
  /** Extra words that should find it (ids, aliases, failure modes), not shown. */
  keys?:string;
  /** True when the link leaves the site; it opens in a new tab. */
  external?:boolean;
}

/** Lower case, accents removed, punctuation turned into spaces. */
export function normalize(text:string):string{
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
}

const KIND_BOOST:Record<SearchKind,number>={Page:6,Tracker:5,Writer:4,Record:3,Article:2,Scenario:1};

/**
 * How well an item matches a query, or 0 for no match. Every word of the query has to appear somewhere in the title,
 * the line under it or the hidden keys. Then: the title starting with the query beats a title word starting with
 * it, which beats the query anywhere in the title, which beats a match outside the title.
 */
export function scoreItem(item:SearchItem,query:string):number{
  const q=normalize(query);
  if(!q)return 0;
  const title=normalize(item.title);
  const haystack=`${title} ${normalize(item.sub)} ${normalize(item.keys??"")}`;
  const words=haystack.split(" ");
  const terms=q.split(" ");
  // Each term must be a whole word or the start of one, so a half-typed word still matches.
  if(!terms.every((term)=>words.some((word)=>word.startsWith(term))))return 0;
  const titleWords=title.split(" ");
  let score=10;
  if(title===q)score=120;
  else if(title.startsWith(q))score=100;
  else if(titleWords.some((word)=>word.startsWith(q)))score=70;
  else if(title.includes(q))score=50;
  else if(terms.every((term)=>titleWords.some((word)=>word.startsWith(term))))score=40;
  return score+KIND_BOOST[item.kind];
}

/** The best matches, best first; equal scores keep the shorter title first, then the index order. */
export function searchSite(items:readonly SearchItem[],query:string,limit=8):SearchItem[]{
  return items
    .map((item,index)=>({item,index,score:scoreItem(item,query)}))
    .filter((hit)=>hit.score>0)
    .sort((a,b)=>b.score-a.score||a.item.title.length-b.item.title.length||a.index-b.index)
    .slice(0,limit)
    .map((hit)=>hit.item);
}

/** The full records search, offered under the suggestions for anything typed. */
export const recordsSearchHref=(query:string)=>`/records?q=${encodeURIComponent(query.trim().slice(0,80))}#list`;
