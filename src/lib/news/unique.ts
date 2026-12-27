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
