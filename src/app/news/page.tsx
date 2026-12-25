import type {Metadata} from "next";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {NewsEmpty,NewsFilters,NewsHeadlines,NewsLead,NewsPictureGrid,hasNewsImage} from "@/components/news/news-desk";
import {byDay} from "@/lib/frontier/entity-news";
import {arrangeStories} from "@/lib/news/arrange";
import {loadNewsDeskData} from "@/lib/threat/live";
import {filterDeskRows,parseDeskFilters} from "@/lib/threat/news-desk";

export const metadata:Metadata={title:"News desk",description:"Stories behind the threat index, each with its source, publication time and how it was tagged.",alternates:{canonical:"/news"}};

export const dynamic="force-dynamic";

export default async function NewsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const filters=parseDeskFilters(await searchParams);
  const now=new Date();
  const {rows,feeds,tagger,error}=await loadNewsDeskData(now,{relevantOnly:filters.view==="threats"});
  const visible=filterDeskRows(rows,filters);
  const classified=rows.filter((row)=>row.classification?.status==="classified").length;
  const {lead,featured,rest}=arrangeStories(visible,hasNewsImage);
  const pictures=(lead&&hasNewsImage(lead)?1:0)+featured.length;
  return <AppShell active="news">
    <PageHero tone="blue" tag={`News desk · ${filters.view==="threats"?"threat-relevant stories":"every story"} · last 7 days`} title={<>News<span className="text-inverse-muted">, sourced.</span></>}
      lede={<p>Breaking stories across the AI industry, big tech, the arts, security and policy, each with its publisher and time, and <span className="text-white">tagged for how it threatens people or systems</span>.</p>}
      stats={[{value:rows.length.toLocaleString("en-US"),label:filters.view==="threats"?"Threat stories":"Stories"},{value:classified.toLocaleString("en-US"),label:"Classified"},{value:new Set(rows.map((row)=>row.sourceName)).size,label:"Publishers"}]}
      note={feeds.stale?<span className="!text-[#ff8a9a]">Stale: the news feeds have missed a scheduled run.</span>:undefined}/>
    <section className="pt-2">
      {error&&<div className="mb-8 border-y hairline bg-surface px-5 py-6"><p className="font-medium">News data could not be loaded.</p><p className="mt-1 text-sm text-muted">{error}</p></div>}
      <NewsFilters filters={filters}/>
      <p className="meta mt-6 mb-3 px-1">{visible.length} {visible.length===1?"story":"stories"} shown</p>
      {!lead?<NewsEmpty/>:<div className="space-y-2">
        <NewsLead row={lead} now={now.getTime()}/>
        <NewsPictureGrid rows={featured} now={now.getTime()}/>
        {rest.length>0&&<>
          <h2 className="eyebrow px-1 pt-8 pb-1">More headlines</h2>
          <NewsHeadlines days={byDay(rest)} now={now.getTime()}/>
        </>}
      </div>}
      <p className="mt-5 text-xs leading-5 text-muted">Headlines link to the original publisher. {pictures>0?"Images are the ones each publisher attached to the story in its own feed, shown at a smaller size; stories without one are shown without one. ":"Stories show an image only when the publisher attached one in its feed. "}{tagger.kind==="claude"?"Summaries come from the source or from Claude’s neutral one-line summary. Tags are machine-generated and can be wrong; open “Why” to see the reasoning.":"Summaries come from the source. Tags come from free keyword rules that match phrases in the headline and summary. They miss context and can be wrong; open “Why” to see exactly which phrases matched."}</p>
    </section>
  </AppShell>;
}
