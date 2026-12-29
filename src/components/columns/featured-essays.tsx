import Link from "next/link";
import {essayDate,type FeaturedEssay} from "@/lib/columns/featured-essays";

/** Hand-picked essays, each linking out to the author's own site. showAuthor: false on a person's own page. */
export function FeaturedEssays({essays,id,title,note,showAuthor=true}:{essays:readonly FeaturedEssay[];id:string;title:string;note:string;showAuthor?:boolean}){
  if(!essays.length)return null;
  return <section aria-labelledby={id} className="pt-12">
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3 px-1"><h2 id={id} className="h-section">{title}</h2><p className="meta max-w-xl">{note}</p></div>
    <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">{essays.map((essay)=><li key={essay.url} className="card flex flex-col p-5">
      <p className="meta">{showAuthor&&<>{essay.entity?<Link href={`/tracker/${essay.entity}`} className="text-ink hover:underline">{essay.author}</Link>:<span className="text-ink">{essay.author}</span>} · </>}{essayDate(essay.published)}</p>
      <h3 className="mt-2 text-[17px] leading-snug"><a href={essay.url} target="_blank" rel="noopener" className="hover:underline">{essay.title}</a></h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-muted">{essay.summary}</p>
      <p className="meta mt-3" title={`Retrieved ${essay.retrieved_at.slice(0,10)} · SHA-256 ${essay.content_hash}`}>On {essay.publication}</p>
    </li>)}</ul>
  </section>;
}
