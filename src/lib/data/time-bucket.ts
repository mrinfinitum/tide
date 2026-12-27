/** How long a cached database read is kept (src/lib/data/cached-reads.ts), in seconds. */
export const READ_TTL_SECONDS=300;
const BUCKET_MS=READ_TTL_SECONDS*1000;

/** An ISO timestamp rounded down to the start of its cache period, so reads within the same few minutes share one
 *  cache entry. Rounding down only ever moves a window's end earlier, so it can never admit later data. */
export function bucketIso(iso:string):string{
  const ms=Date.parse(iso);
  return Number.isNaN(ms)?iso:new Date(Math.floor(ms/BUCKET_MS)*BUCKET_MS).toISOString();
}
