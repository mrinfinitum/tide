import {NewsStory} from "@/components/news/news-desk";
import {StoryModal} from "@/components/news/story-modal";
import {splitHeadline} from "@/lib/headline";
import {currentTimeMs} from "@/lib/frontier/timeline";
import {loadStory} from "@/lib/threat/live";

export const dynamic="force-dynamic";

// A story opened from a link inside the site shows here, over the page the reader was on. Opened directly, the
// same address renders the full story page (src/app/news/[id]/page.tsx).
export default async function StoryPopup({params}:{params:Promise<{id:string}>}){
  const {row,error}=await loadStory((await params).id);
  if(!row)return <StoryModal label="Story unavailable"><div className="card p-6 pr-16"><p className="font-medium">{error??"This story is no longer stored."}</p></div></StoryModal>;
  return <StoryModal label={splitHeadline(row.title,row.sourceName).headline}><NewsStory row={row} now={currentTimeMs()} compact/></StoryModal>;
}
