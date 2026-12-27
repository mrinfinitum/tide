import type {StoryContribution} from "./engine";

export interface StoryTotal {newsItemId:string;title:string;url:string;sourceName:string;total:number;parts:StoryContribution[]}

/** The index's per-category contributions grouped by story, largest total first, so each story shows once with
 *  every part it adds. Totals are sums of the engine's own contributions; nothing is recomputed. */
export function contributionsByStory(contributions:readonly StoryContribution[],limit=12):StoryTotal[]{
  const byStory=new Map<string,StoryTotal>();
  for(const item of contributions){
    const story=byStory.get(item.newsItemId)??{newsItemId:item.newsItemId,title:item.title,url:item.url,sourceName:item.sourceName,total:0,parts:[]};
    story.total+=item.contribution;
    story.parts.push(item);
    byStory.set(item.newsItemId,story);
  }
  return [...byStory.values()]
    .map((story)=>({...story,parts:story.parts.toSorted((a,b)=>b.contribution-a.contribution)}))
    .toSorted((a,b)=>b.total-a.total||a.newsItemId.localeCompare(b.newsItemId))
    .slice(0,limit);
}
