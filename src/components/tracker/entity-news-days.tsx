import {StoryLink} from "@/components/news/story-link";
import {StoryPicture} from "@/components/news/news-desk";
import {leadStory,type EntityStory,type NewsDay} from "@/lib/frontier/entity-news";
import {splitHeadline} from "@/lib/headline";
import {displayableNewsImage} from "@/lib/news/image-hosts";

// An entity's headlines as a dated timeline: a rail with each day's date and how busy it was, then the day's lead
// story as a large card and the rest as a grid of cards. Most stored headlines come without a picture, so every card
// works as text; the publisher's own photo leads the day only when one of its stories has one. The page shows seven
// a day, so a lead and six cards fill two rows of three, or three of two.

const weekday=(day:string)=>new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB",{weekday:"short",timeZone:"UTC"});
const month=(day:string)=>new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB",{month:"short",timeZone:"UTC"});
const fullDate=(day:string)=>new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
const timeLabel=(iso:string)=>`${iso.slice(11,16)} UTC`;
const picture=(story:EntityStory)=>displayableNewsImage(story.imageUrl);

/** The publisher's initial in a small round mark, then its name and the time. Decoration only: no logo is implied. */
function Source({publisher,publishedAt,className=""}:{publisher:string;publishedAt:string;className?:string}){
  return <p className={`flex min-w-0 items-center gap-2 text-[12.5px] text-muted ${className}`}>
    <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-raised text-[10px] font-semibold text-ink shadow-[inset_0_0_0_1px_var(--hairline)]">{publisher.trim().charAt(0).toUpperCase()}</span>
    <span className="truncate"><span className="font-medium text-ink">{publisher}</span><span aria-hidden> · </span><time dateTime={publishedAt}>{timeLabel(publishedAt)}</time></span>
  </p>;
}

/** The day's lead (its newest story with a photo, else its newest), wide: the photo beside the headline, or a tinted text card. */
function Lead({story}:{story:EntityStory}){
  const {headline,publisher}=splitHeadline(story.title,story.sourceName);
  const photo=picture(story);
  return <StoryLink id={story.id} className={`card group grid overflow-hidden transition-shadow hover:shadow-[inset_0_0_0_1px_var(--line),0_18px_40px_-28px_rgba(0,0,0,.55)] ${photo?"sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]":"hue-glow"}`}>
    {photo&&<StoryPicture src={photo} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="aspect-[16/9] sm:aspect-auto sm:min-h-56"/>}
    <span className="flex flex-col justify-between gap-6 p-5 md:p-7">
      <span className="block">
        <span className="block text-balance text-[clamp(1.25rem,2vw,1.6rem)] font-medium leading-[1.25] tracking-[-.015em] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{headline}</span>
      </span>
      <Source publisher={publisher} publishedAt={story.publishedAt}/>
    </span>
  </StoryLink>;
}

/** One story. On phones the day's stories share one card as a compact list; from small tablets up each is its own card. */
function Card({story}:{story:EntityStory}){
  const {headline,publisher}=splitHeadline(story.title,story.sourceName);
  const photo=picture(story);
  return <li className="flex">
    <StoryLink id={story.id} className="group flex w-full flex-col overflow-hidden sm:rounded-panel sm:bg-surface sm:shadow-[inset_0_0_0_1px_var(--hairline)] sm:transition-shadow sm:hover:shadow-[inset_0_0_0_1px_var(--line),0_14px_30px_-24px_rgba(0,0,0,.55)]">
      {photo&&<StoryPicture src={photo} sizes="(min-width: 1280px) 22vw, 40vw" className="hidden aspect-[16/8] sm:block"/>}
      <span className="flex flex-1 flex-col justify-between gap-2.5 px-4 py-3.5 sm:gap-4 sm:p-5">
        <span className="line-clamp-4 text-[15.5px] leading-[1.45] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{headline}</span>
        <Source publisher={publisher} publishedAt={story.publishedAt}/>
      </span>
    </StoryLink>
  </li>;
}

const GRID="divide-y divide-[var(--line)] overflow-hidden rounded-panel bg-surface shadow-[inset_0_0_0_1px_var(--hairline)] sm:grid sm:grid-cols-2 sm:gap-3 sm:divide-y-0 sm:overflow-visible sm:rounded-none sm:bg-transparent sm:shadow-none xl:grid-cols-3";

/** The date and how busy the day was against the busiest day shown: sticky beside the cards on wide screens. */
function Rail({day,count,peak}:{day:string;count:number;peak:number}){
  return <h3 className="flex items-end gap-4 md:sticky md:top-24 md:flex-col md:items-start md:gap-3 md:self-start">
    <span className="sr-only">{fullDate(day)}</span>
    <span aria-hidden className="flex items-end gap-3 md:flex-col md:items-start md:gap-1">
      <span className="number text-[44px] leading-[.85] tracking-[-.04em] md:text-[56px]">{Number(day.slice(8,10))}</span>
      <span className="eyebrow pb-0.5 md:pb-0">{weekday(day)} · {month(day)}</span>
    </span>
    <span className="ml-auto flex w-28 flex-col gap-1.5 md:ml-0 md:w-full">
      <span aria-hidden className="block h-1 overflow-hidden rounded-full bg-raised"><span className="hue-dot block h-full rounded-full" style={{width:`${Math.max(6,100*count/peak)}%`}}/></span>
      <span className="meta">{count} {count===1?"headline":"headlines"}</span>
    </span>
  </h3>;
}

export function EntityNewsDays({days}:{days:readonly NewsDay<EntityStory>[]}){
  const peak=Math.max(1,...days.map((d)=>d.shown.length+d.more.length));
  return <ol className="space-y-12 md:space-y-14">{days.map((d)=>{
    const {lead,rest}=leadStory(d.shown,(story)=>picture(story)!==null);
    return <li key={d.day} className="grid gap-4 border-t hairline pt-6 md:grid-cols-[9rem_minmax(0,1fr)] md:gap-8 md:pt-8">
      <Rail day={d.day} count={d.shown.length+d.more.length} peak={peak}/>
      <div className="min-w-0 space-y-3">
        {lead&&<Lead story={lead}/>}
        {rest.length>0&&<ul className={GRID}>{rest.map((story)=><Card key={story.id} story={story}/>)}</ul>}
        {d.more.length>0&&<details className="group pt-1">
          <summary className="pill pill-sm inline-flex cursor-pointer list-none text-muted hover:text-ink"><span className="group-open:hidden">{d.more.length} more from this day</span><span className="hidden group-open:inline">Show fewer</span></summary>
          <ul className={`mt-3 ${GRID}`}>{d.more.map((story)=><Card key={story.id} story={story}/>)}</ul>
        </details>}
      </div>
    </li>;
  })}</ol>;
}
