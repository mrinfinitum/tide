import {splitHeadline} from "@/lib/headline";
import Link from "next/link";
import type {CategoryComponent} from "@/lib/threat/engine";
import {CATEGORY_DEFINITIONS} from "@/lib/threat/taxonomy";

export function CategoryGrid({components}:{components:readonly CategoryComponent[]}){
  const ordered=[...components].sort((a,b)=>b.score-a.score);
  return <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4 md:gap-3">{ordered.map((component)=>{
    const definition=CATEGORY_DEFINITIONS[component.category];
    const lead=component.topStories[0];
    const hot=component.score>=60;
    return <article key={component.category} className="card flex flex-col p-6">
      <div className="flex items-start justify-between gap-4"><h3 className="display text-[clamp(1.25rem,1.7vw,1.55rem)] leading-[1.1]">{definition.label}</h3><p className={`number text-4xl leading-none ${hot?"text-rust":""}`}>{Math.round(component.score)}</p></div>
      <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-line" aria-hidden><div className={`h-full rounded-full ${hot?"bg-rust":"accent-bar"}`} style={{width:`${Math.min(100,component.score)}%`}}/></div>
      <p className="mt-4 text-sm leading-6 text-muted">{definition.description}</p>
      {lead?<div className="mt-4 border-t hairline pt-4"><p className="meta">Top story · {splitHeadline(lead.title,lead.sourceName).publisher}</p><a href={lead.url} target="_blank" rel="noreferrer" className="mt-1 block text-[15px] leading-6 hover:underline">{splitHeadline(lead.title,lead.sourceName).headline}</a></div>
        :<p className="mt-4 text-sm text-muted">No classified stories this week.</p>}
      <div className="mt-auto flex items-center justify-between pt-5"><p className="eyebrow">{component.storyCount} stories · weight {Math.round(component.weight*100)}%</p><Link href={`/news?category=${component.category}`} className="pill !py-1 !text-[12px]">View ↗</Link></div>
    </article>;
  })}</div>;
}
