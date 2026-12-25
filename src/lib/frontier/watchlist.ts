// The home page watchlist: the tracked names a visitor chooses to follow. Like the board layout it lives in a
// small first-party cookie (a list of entity slugs, nothing personal) so the server renders it directly.

export const WATCH_COOKIE="fd-watch";
export const MAX_WATCH=12;
/** Shown until a visitor makes their own list, and labelled as a starter list. */
export const STARTER_WATCHLIST=["openai","anthropic","nvidia","elon-musk"] as const;

export interface Watchlist{slugs:string[];starter:boolean}

/** "openai.nvidia.elon-musk" -> slugs, keeping only known names, in order, without duplicates, at most
 *  MAX_WATCH. A missing or unreadable cookie gives the starter list; "none" an empty, chosen list. */
export function parseWatchlist(raw:string|undefined|null,known:ReadonlySet<string>):Watchlist{
  if(raw==="none")return {slugs:[],starter:false};
  const slugs:string[]=[];
  if(raw&&raw.length<=600)for(const slug of raw.split(".")){
    if(/^[a-z0-9-]+$/.test(slug)&&known.has(slug)&&!slugs.includes(slug))slugs.push(slug);
    if(slugs.length>=MAX_WATCH)break;
  }
  return slugs.length?{slugs,starter:false}:{slugs:STARTER_WATCHLIST.filter((slug)=>known.has(slug)),starter:true};
}

export function serializeWatchlist(slugs:readonly string[]):string{
  const unique=[...new Set(slugs)].slice(0,MAX_WATCH);
  return unique.length?unique.join("."):"none";
}
