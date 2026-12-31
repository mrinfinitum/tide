// Accounting for database reads: what each trip to Neon moved, so the monthly transfer allowance can be traced.

/** Results this size or larger are near Next's 2 MB cache limit; past it the read is not cached and runs on every
 *  request, which spends the database's monthly transfer allowance. */
export const CACHE_WARN_BYTES=1_500_000;

/** Runs only on a cache miss, so every line it logs is a real trip to the database, with the size it moved. */
export function measuredRead<A extends unknown[],R>(name:string,read:(...args:A)=>Promise<R>):(...args:A)=>Promise<R>{
  return async(...args:A)=>{
    const result=await read(...args);
    const bytes=new TextEncoder().encode(JSON.stringify(result)??"").length;
    if(bytes>=CACHE_WARN_BYTES)console.warn(`[db-read] ${name}: ${bytes} bytes, near or over the 2 MB cache limit`);
    else console.info(`[db-read] ${name}: ${bytes} bytes`);
    return result;
  };
}
