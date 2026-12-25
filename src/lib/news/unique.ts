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
