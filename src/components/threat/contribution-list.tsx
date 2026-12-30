import type {NewsDeskRow} from "@/lib/data/repositories/news";
import type {StoryTotal} from "@/lib/threat/story-contributions";
import {CATEGORY_DEFINITIONS,SEVERITY_LABELS,STAGE_LABELS} from "@/lib/threat/taxonomy";
import {StoryCard,StoryGrid} from "@/components/news/news-desk";
import {severityClass} from "./format";
import {StoryLink} from "@/components/news/story-link";

/** How much one story adds to the index and why: its total, then each category's share with the engine's own
 *  weights, so every point on the dial traces to a story. */
function Contribution({story,rank}:{story:StoryTotal;rank:number}){
  return <div className="mt-4 rounded-[12px] bg-[var(--chip)] px-3.5 py-3">
    <p className="flex items-baseline justify-between gap-3"><span className="t-status text-ink">#{rank} on the index</span><span className="number accent-text text-[22px] leading-none">+{story.total.toFixed(2)}</span></p>
    <ul className="mt-2 space-y-1.5 text-[12px] leading-5 text-muted">{story.parts.map((part)=><li key={part.category}>
      <span className="font-medium text-ink">{CATEGORY_DEFINITIONS[part.category].short}</span> · <span className={severityClass(part.severity)}>{SEVERITY_LABELS[part.severity]}</span> · {STAGE_LABELS[part.stage]}
      <span className="block font-mono text-[11px]">{part.severityWeight} sev × {part.stageWeight} stage × {part.sourceWeight} source × {part.decay.toFixed(2)} decay = +{part.contribution.toFixed(2)}</span>
    </li>)}</ul>
  </div>;
}

/** The stories moving the index, as the news desk's cards. A story the desk can't load still shows, from the
 *  index's own record of it (headline, source and link), never a made-up card. */
export function ContributionList({stories,rows,now}:{stories:readonly StoryTotal[];rows:readonly NewsDeskRow[];now:number}){
  if(stories.length===0)return <div className="card px-6 py-10"><p className="font-medium">No threat-relevant stories have been classified in this window.</p><p className="mt-2 text-sm text-muted">Run the news ingestion and classification jobs. TIDE will not fill the list with invented stories.</p></div>;
  const byId=new Map(rows.map((row)=>[row.id,row]));
  return <StoryGrid>{stories.map((story,index)=>{
    const row=byId.get(story.newsItemId);
    const extra=<Contribution story={story} rank={index+1}/>;
    if(row)return <StoryCard key={story.newsItemId} row={row} now={now} extra={extra} noPhotoPanel={false}/>;
    return <li key={story.newsItemId} className="card flex flex-col p-5 md:p-6">
      <p className="t-source">{story.sourceName}</p>
      <h3 className="mt-2 text-[17px] leading-snug font-semibold tracking-[-.015em]"><StoryLink id={story.newsItemId} className="hover:underline">{story.title}</StoryLink></h3>
      {extra}
    </li>;
  })}</StoryGrid>;
}
