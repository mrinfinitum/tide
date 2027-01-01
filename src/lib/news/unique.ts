/** One row per URL (an upsert may not touch a row twice in one statement). The first source to list a
 *  story keeps it; a later copy only contributes an image the first one lacked. */
export function uniqueByUrl<T extends {url:string;imageUrl?:string|null}>(rows:readonly T[]):T[]{
  const byUrl=new Map<string,T>();
  for(const row of rows){
    const seen=byUrl.get(row.url);
    if(!seen)byUrl.set(row.url,row);
    else if(!seen.imageUrl&&row.imageUrl)byUrl.set(row.url,{...seen,imageUrl:row.imageUrl});
  }
  return [...byUrl.values()];
}

/** The longest story link stored, in UTF-8 bytes. The unique index on news_items.url holds at most 2704 bytes per
 *  entry (Postgres btree limit), and one longer link fails the whole batch it is written in, so longer links are
 *  left out and reported instead. 2000 leaves room for the index's own overhead. */
export const MAX_STORED_URL_BYTES=2000;

/** Splits stories into those whose link can be stored and those whose link is too long to index. */
export function partitionStorableUrls<T extends {url:string}>(rows:readonly T[]):{storable:T[];tooLong:T[]}{
  const storable:T[]=[];const tooLong:T[]=[];
  for(const row of rows)(new TextEncoder().encode(row.url).length>MAX_STORED_URL_BYTES?tooLong:storable).push(row);
  return {storable,tooLong};
}

/** A headline reduced for comparing stories across feeds: lower case, letters and digits only. */
export const headlineKey=(headline:string)=>headline.toLowerCase().normalize("NFKD").replace(/['’‘]/g,"").replace(/[^a-z0-9]+/g," ").trim();

/**
 * One row per story when the same headline arrives from several feeds (typically Google News, with no picture, and
 * the publisher's own feed, with one). The story keeps the place of its first (newest-first: newest) copy, and the
 * copy shown is the first that has a picture, else the first. Headlines under four words are never merged.
 */
export function oneRowPerStory<T>(rows:readonly T[],headlineOf:(row:T)=>string,hasImage:(row:T)=>boolean):T[]{
  const slots:T[]=[];
  const slotByKey=new Map<string,number>();
  for(const row of rows){
    const key=headlineKey(headlineOf(row));
    const at=key.split(" ").length>=4?slotByKey.get(key):undefined;
    if(at===undefined){
      if(key.split(" ").length>=4)slotByKey.set(key,slots.length);
      slots.push(row);
    }else if(!hasImage(slots[at])&&hasImage(row))slots[at]=row;
  }
  return slots;
}
