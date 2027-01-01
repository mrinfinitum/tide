import {StoryPicture} from "@/components/news/news-desk";
import {displayableNewsImage} from "@/lib/news/image-hosts";
import type {AiIndustryNewsItem} from "@/lib/types/ai-capital";

const date=(value:string)=>new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(value));

/** The companies' own posts as cards: the picture each company attached in its feed (when it attached one and its
 *  host is one this site may show), then who posted it and when, the headline and the post's own summary. Posts with
 *  no picture get a plain type panel in the same frame, labelled "No photo", and come after the ones with a picture. Each card opens the post on the company's site. */
export function AiNewsFeed({items}:{items:readonly AiIndustryNewsItem[]}){
  if(items.length===0)return <div className="card px-6 py-10"><p className="font-medium">Official feeds are temporarily unavailable.</p><p className="mt-2 text-sm text-muted">Frontier Drift will not replace missing headlines with invented news.</p></div>;
  // Posts with a picture first, so picture cards and text cards fill their own rows; each group stays newest first.
  const ordered=[...items].sort((a,b)=>Number(!displayableNewsImage(a.image))-Number(!displayableNewsImage(b.image)));
  return <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{ordered.map((item)=>{
    const photo=displayableNewsImage(item.image);
    return <li key={item.id} className="card group relative flex flex-col overflow-hidden">
      {photo?<StoryPicture src={photo} sizes="(min-width: 1280px) 31vw, (min-width: 640px) 46vw, 100vw" className="aspect-[16/10]"/>
        :<div aria-hidden className="news-paper news-paper-1 relative flex aspect-[16/10] flex-col justify-between p-5 md:p-6">
          <p className="relative flex items-center justify-between gap-3"><span className="eyebrow">Company post</span><span className="mono text-[11px] tracking-[.08em] text-muted uppercase">No photo</span></p>
          <p className="display relative text-[clamp(1.5rem,2.2vw,2rem)] leading-[1.1]">{item.source}</p>
        </div>}
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <p className="t-source">{item.source} · <time dateTime={item.publishedAt}>{date(item.publishedAt)}</time></p>
        <h3 className="mt-2 text-[17px] leading-snug font-semibold tracking-[-.015em] md:text-[18px]"><a href={item.url} target="_blank" rel="noreferrer" className="no-ext after:absolute after:inset-0 group-hover:underline">{item.title}<span className="ext-icon" aria-hidden/><span className="sr-only"> (opens in a new tab)</span></a></h3>
        {item.summary&&<p className={`mt-2 text-[14px] leading-6 text-muted line-clamp-3`}>{item.summary}</p>}
        <p aria-hidden className="mt-auto pt-4 text-[13px] font-medium text-ink">Read on {item.source} <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span></p>
      </div>
    </li>;
  })}</ul>;
}
