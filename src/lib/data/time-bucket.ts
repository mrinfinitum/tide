// Neon's free plan allows 5 GB of database network transfer a month, and every cached read that refills costs its
// full size again. The feeds and scores are written by daily cron jobs, which also refresh these caches when they
// write (refreshCachedReads), so the periods below only bound how stale a page can get if a refresh is missed.

/** How long a cached database read is kept (src/lib/data/cached-reads.ts), in seconds, and the period window ends
 *  are rounded down to. */
export const READ_TTL_SECONDS=3600;
/** How long the day-keyed reads (window starts rounded to the day) are kept, in seconds. */
export const DAY_READ_TTL_SECONDS=24*3600;
const BUCKET_MS=READ_TTL_SECONDS*1000;
const DAY_MS=86_400_000;

/** An ISO timestamp rounded down to the start of its cache period (the hour), so reads within the same hour share
 *  one cache entry. Rounding down only ever moves a window's end earlier, so it can never admit later data. */
export function bucketIso(iso:string):string{
  const ms=Date.parse(iso);
  return Number.isNaN(ms)?iso:new Date(Math.floor(ms/BUCKET_MS)*BUCKET_MS).toISOString();
}

/** An ISO timestamp rounded down to the start of its UTC day. Used for window starts: an earlier start only reads a
 *  few more older rows, which the callers either filter out again or count as documented, and never later ones. */
export function dayIso(iso:string):string{
  const ms=Date.parse(iso);
  return Number.isNaN(ms)?iso:new Date(Math.floor(ms/DAY_MS)*DAY_MS).toISOString();
}
