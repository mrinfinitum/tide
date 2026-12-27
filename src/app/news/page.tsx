import type {Metadata} from "next";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import Link from "next/link";
import {NewsCards,NewsEmpty,NewsFilters,NewsLead,hasNewsImage} from "@/components/news/news-desk";
import {byDay} from "@/lib/frontier/entity-news";
import {arrangeStories} from "@/lib/news/arrange";
import {NEWS_DESK_LIMIT,loadNewsDeskData} from "@/lib/threat/live";
import {deskQuery,filterDeskRows,parseDeskFilters} from "@/lib/threat/news-desk";
import {pageMetadata} from "@/lib/frontier/seo";
import {SpotlightPanel} from "@/components/news/spotlight-panel";
import {AI_EXPOSURE} from "@/lib/news/spotlights";
import {loadSpotlightNews} from "@/lib/news/spotlight-live";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

/** Story cards per page, after the lead. */
const PAGE_SIZE=45;

export const metadata:Metadata=pageMetadata({title:"News desk",description:"Stories behind the threat index, each with its source, publication time and how it was tagged.",path:"/news"});

export const dynamic="force-dynamic";

export default async function NewsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams;
  const filters=parseDeskFilters(params);
  const requestedPage=Number(Array.isArray(params.page)?params.page[0]:params.page);
  const now=new Date();
  const [{rows,feeds,tagger,error},spotlight]=await Promise.all([loadNewsDeskData(now,{relevantOnly:filters.view==="threats"}),loadSpotlightNews(AI_EXPOSURE,now,6)]);
  const visible=filterDeskRows(rows,filters);
  const classified=rows.filter((row)=>row.classification?.status==="classified").length;
  const {lead,rest}=arrangeStories(visible,hasNewsImage,{featuredCount:0,leadWindow:150});
  const pages=Math.max(1,Math.ceil(rest.length/PAGE_SIZE));
  const page=Number.isInteger(requestedPage)&&requestedPage>=1&&requestedPage<=pages?requestedPage:1;
  const shown=rest.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
  const pageHref=(target:number)=>{const base=deskQuery(filters,{});return target===1?`/news${base}`:`/news${base}${base?"&":"?"}page=${target}`;};
  return <AppShell active="news">
    <JsonLd data={sectionGraph("/news","CollectionPage")}/>
    <PageHero tone="blue" eyebrow={`${rows.length.toLocaleString("en-US")}${rows.length>=NEWS_DESK_LIMIT?"+":""} ${filters.view==="threats"?"threat-relevant stories":"stories"} · ${new Set(rows.map((row)=>row.sourceName)).size} publishers · last 7 days`} title="News desk"
      lede={<p>Stories across the AI industry, big tech, the arts, security and policy, each with its publisher and time, tagged for how it threatens people or systems.</p>}
      note={feeds.stale?<span className="!text-[#ff8a9a]">Stale: the news feeds have missed a scheduled run.</span>:undefined}/>
    <section className="pt-2">
      {error&&<div className="mb-8 border-y hairline bg-surface px-5 py-6"><p className="font-medium">News data could not be loaded.</p><p className="mt-1 text-sm text-muted">{error}</p></div>}
      {page===1&&<div className="mb-10 [&>section]:!pt-0"><SpotlightPanel spotlight={AI_EXPOSURE} rows={spotlight.rows} error={spotlight.error} now={now.getTime()}/></div>}
      <NewsFilters filters={filters}/>
      <p className="meta mt-6 mb-3 px-1">{visible.length} {visible.length===1?"story":"stories"} shown{rows.length>=NEWS_DESK_LIMIT?` (the newest ${NEWS_DESK_LIMIT})`:""}</p>
      {!lead?<NewsEmpty/>:<div className="space-y-2">
        {page===1&&<NewsLead row={lead} now={now.getTime()}/>}
        <NewsCards days={byDay(shown)} now={now.getTime()}/>
        {pages>1&&<nav aria-label="Pages" className="flex items-center justify-between gap-4 px-1 pt-6">
          {page>1?<Link href={pageHref(page-1)} className="pill">← Newer</Link>:<span/>}
          <p className="meta">Page {page} of {pages}</p>
          {page<pages?<Link href={pageHref(page+1)} className="pill">Older →</Link>:<span/>}
        </nav>}
      </div>}
      <p className="mt-5 text-xs leading-5 text-muted">Each story opens a page with its summary and tags, and links to the original publisher. Photos are the ones each publisher attached in its own feed, shown at a smaller size. Stories without one show a plain tile with the publisher’s name, marked “No photo”, never a stand-in picture. {tagger.kind==="claude"?"Summaries come from the source or from Claude’s neutral one-line summary. Tags are machine-generated and can be wrong; open “Why” to see the reasoning.":"Summaries come from the source. Tags come from free keyword rules that match phrases in the headline and summary. They miss context and can be wrong; open “Why” to see exactly which phrases matched."}</p>
    </section>
  </AppShell>;
}
