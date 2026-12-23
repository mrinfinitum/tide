import type {AiIndustryNewsItem} from "@/lib/types/ai-capital";

const date=(value:string)=>new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric"}).format(new Date(value));

export function AiNewsFeed({items}:{items:readonly AiIndustryNewsItem[]}){
  if(items.length===0)return <div className="border-y hairline bg-surface px-5 py-10"><p className="font-medium">Official feeds are temporarily unavailable.</p><p className="mt-2 text-sm text-muted">TIDE will not replace missing headlines with invented news.</p></div>;
  return <div className="grid border-t hairline lg:grid-cols-2">{items.map((item)=><article key={item.id} className="border-b hairline py-6 lg:px-6 lg:odd:border-r lg:first:pl-0"><p className="eyebrow">{item.source} · {date(item.publishedAt)}</p><h3 className="mt-3 text-xl font-medium leading-snug tracking-[-.025em]"><a href={item.url} target="_blank" rel="noreferrer" className="hover:text-sea">{item.title} ↗</a></h3>{item.summary&&<p className="mt-3 line-clamp-3 text-sm leading-6 text-muted">{item.summary}</p>}</article>)}</div>;
}
