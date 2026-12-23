import Link from "next/link";
import type {CategoryComponent} from "@/lib/threat/engine";
import {CATEGORY_DEFINITIONS} from "@/lib/threat/taxonomy";

export function CategoryGrid({components}:{components:readonly CategoryComponent[]}){
  const ordered=[...components].sort((a,b)=>b.score-a.score);
  return <div className="grid border-t hairline sm:grid-cols-2 xl:grid-cols-4">{ordered.map((component)=>{
    const definition=CATEGORY_DEFINITIONS[component.category];
    const lead=component.topStories[0];
    return <article key={component.category} className="flex flex-col border-b hairline py-6 sm:px-5 sm:[&:nth-child(odd)]:border-r xl:border-r xl:[&:nth-child(4n)]:border-r-0">
      <div className="flex items-baseline justify-between gap-4"><p className="eyebrow">{definition.label}</p><p className={`number text-4xl ${component.score>=60?"text-rust":""}`}>{Math.round(component.score)}</p></div>
      <div className="mt-3 h-1.5 w-full bg-surface" aria-hidden><div className={`h-full ${component.score>=60?"bg-rust":"bg-sea"}`} style={{width:`${Math.min(100,component.score)}%`}}/></div>
      <p className="mt-4 text-sm leading-6 text-muted">{definition.description}</p>
      {lead?<p className="mt-4 text-sm leading-6"><span className="eyebrow mr-2">Top story</span><a href={lead.url} target="_blank" rel="noreferrer" className="hover:text-sea">{lead.title} ↗</a></p>
        :<p className="mt-4 text-sm text-muted">No classified stories this week.</p>}
      <div className="mt-auto flex items-center justify-between pt-5"><p className="eyebrow">{component.storyCount} stories · weight {Math.round(component.weight*100)}%</p><Link href={`/news?category=${component.category}`} className="eyebrow underline decoration-line underline-offset-4 hover:text-ink">View →</Link></div>
    </article>;
  })}</div>;
}
