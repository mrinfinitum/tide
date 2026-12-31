import "server-only";
import {revalidateTag} from "next/cache";

/** The cached page reads (src/lib/data/cached-reads.ts) each job's writes can change, by read name. Every refresh
 *  makes the next visit re-read that entry from the database, and the database's network transfer is metered, so
 *  each job refreshes only what it writes. */
export const READS_CHANGED_BY={
  newsIngest:["latest-run","news-desk","news-volume","news-story","news-stories","tracker-activity","headlines-like","headlines-window","first-headline","unclassified-count","classified-stories-pack"],
  newsClassify:["news-desk","news-volume","news-story","news-stories","unclassified-count","classified-stories-pack"],
  newsImages:["news-desk","news-story","news-stories"],
  indicators:["fred-series"],
  stablecoins:["fred-series","regulatory-documents"],
  columns:["columns"],
  futureFeed:["feed-items","feed-counts"],
} as const satisfies Record<string,readonly string[]>;

/** Marks the named cached reads stale, so pages pick up what a job just wrote. Visitors keep getting the old copy
 *  while one request reads the new rows (stale-while-revalidate), so a refresh costs one read per entry. */
export function refreshCachedReads(names:readonly string[]):void{
  for(const name of names){
    try{revalidateTag(`db-read:${name}`,"max");}catch{/* outside a request (tests, scripts) there is no cache to mark */}
  }
}

/** Wraps a cron job's route handler: after a run that answered with a success status, the named page reads are refreshed. */
export function withReadRefresh<A extends unknown[]>(names:readonly string[],handler:(...args:A)=>Promise<Response>):(...args:A)=>Promise<Response>{
  return async(...args:A)=>{
    const response=await handler(...args);
    if(response.ok)refreshCachedReads(names);
    return response;
  };
}
