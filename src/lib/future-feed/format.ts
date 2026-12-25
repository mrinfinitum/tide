/** A short age such as "just now", "5 min ago", "3 h ago" or "4 days ago". */
export function feedAge(iso:string,asOfMs:number):string{
  const minutes=Math.max(0,Math.round((asOfMs-Date.parse(iso))/60_000));
  if(minutes<2)return "just now";
  if(minutes<60)return `${minutes} min ago`;
  const hours=Math.round(minutes/60);
  if(hours<48)return `${hours} h ago`;
  const days=Math.round(hours/24);
  if(days<60)return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-US",{month:"short",year:"numeric",timeZone:"UTC"});
}

/** Up to `limit` items taken in turn from each source, newest first within each, so no one source fills the view. */
export function mixSources<T extends {source:string}>(items:readonly T[],limit:number):T[]{
  const queues=new Map<string,T[]>();
  for(const item of items){const queue=queues.get(item.source)??[];queue.push(item);queues.set(item.source,queue);}
  const out:T[]=[];
  while(out.length<limit&&[...queues.values()].some((queue)=>queue.length)){
    for(const queue of queues.values()){const next=queue.shift();if(next&&out.length<limit)out.push(next);}
  }
  return out;
}
