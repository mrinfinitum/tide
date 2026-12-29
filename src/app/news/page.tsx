import type {Metadata} from "next";
import {WeeklyBriefLink} from "@/components/layout/weekly-brief-link";
import {AppShell} from "@/components/layout/app-shell";
import Link from "next/link";
import {NewsBento,NewsCards,NewsEmpty,NewsFront,NewsSort,hasNewsImage} from "@/components/news/news-desk";
import {NEWS_DESK_LIMIT,loadNewsDeskData} from "@/lib/threat/live";
import {countTopics,dailyVolume,deskFront,deskQuery,filterDeskRows,groupDeskRows,parseDeskFilters,sortDeskRows} from "@/lib/threat/news-desk";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

/** Story cards per page, after the lead. */
const PAGE_SIZE=45;
/** Stories listed beside the lead. */
const JUST_IN=3;

export const metadata:Metadata=pageMetadata({title:"News desk",description:"Stories behind the threat index, each with its source, publication time and how it was tagged.",path:"/news"});

export const dynamic="force-dynamic";

export default async function NewsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams;
  const filters=parseDeskFilters(params);
  const requestedPage=Number(Array.isArray(params.page)?params.page[0]:params.page);
  const now=new Date();
  // Only stories the classifier tagged as threat signals: the feeds also carry shopping deals and other noise.
  const {rows,feeds,tagger,error}=await loadNewsDeskData(now,{relevantOnly:true});
  const visible=filterDeskRows(rows,filters);
  const classified=rows.filter((row)=>row.classification?.status==="classified").length;
  // The newest story leads with the next few beside it ("Also just in"); the newest recent photo story after it sits in
  // the header; the rest follow in the reader's chosen order.
  const {lead,feature,next,rest:remaining}=deskFront(sortDeskRows(visible,"newest"),hasNewsImage,JUST_IN,false);
  const rest=sortDeskRows(remaining,filters.sort);
  const pages=Math.max(1,Math.ceil(rest.length/PAGE_SIZE));
  const page=Number.isInteger(requestedPage)&&requestedPage>=1&&requestedPage<=pages?requestedPage:1;
  const shown=rest.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
  const pageHref=(target:number)=>{const base=deskQuery(filters,{});return target===1?`/news${base}`:`/news${base}${base?"&":"?"}page=${target}`;};
  return <AppShell active="news">
    <JsonLd data={sectionGraph("/news","CollectionPage")}/>
    <NewsBento eyebrow={`${rows.length.toLocaleString("en-US")}${rows.length>=NEWS_DESK_LIMIT?"+":""} stories · ${new Set(rows.map((row)=>row.sourceName)).size} publishers · last 7 days`}
      lede={<p>Stories across the AI industry, big tech, the arts, security and policy, each with its publisher and time, tagged for how it threatens people or systems.</p>}
      note={feeds.stale?"Stale: the news feeds have missed a scheduled run.":undefined}
      filters={filters} counts={countTopics(rows)} total={rows.length} days={rows.length>0?dailyVolume(rows,now):[]} feature={feature} now={now.getTime()}/>
    <section className="pt-8">
      {error&&<div className="mb-8 border-y hairline bg-surface px-5 py-6"><p className="font-medium">News data could not be loaded.</p><p className="mt-1 text-sm text-muted">{error}</p></div>}
      <NewsSort filters={filters}/>
      <p className="meta mt-6 mb-3 px-1">{visible.length} {visible.length===1?"story":"stories"} shown{rows.length>=NEWS_DESK_LIMIT?` (the newest ${NEWS_DESK_LIMIT})`:""}</p>
      {!lead?<NewsEmpty/>:<div className="space-y-2">
        {page===1&&<NewsFront lead={lead} next={next} now={now.getTime()}/>}
        <NewsCards groups={groupDeskRows(shown,filters.sort)} now={now.getTime()}/>
        {pages>1&&<nav aria-label="Pages" className="flex items-center justify-between gap-4 px-1 pt-6">
          {page>1?<Link href={pageHref(page-1)} className="pill">← Newer</Link>:<span/>}
          <p className="meta">Page {page} of {pages}</p>
          {page<pages?<Link href={pageHref(page+1)} className="pill">Older →</Link>:<span/>}
        </nav>}
      </div>}
    <p className="mt-5 text-xs leading-5 text-muted">Each story opens a page with its summary and tags, and links to the original publisher. Photos are the ones each publisher attached in its own feed, shown at a smaller size; the one in the header is shown in a blue tint. Stories without one are shown as text alone, never with a stand-in picture. {tagger.kind==="claude"?"Summaries come from the source or from Claude’s neutral one-line summary. Tags are machine-generated and can be wrong; open a story to see why it was tagged.":"Summaries come from the source. Tags come from free keyword rules that match phrases in the headline and summary. They miss context and can be wrong; open a story to see exactly which phrases matched."}</p>
    </section>
    <WeeklyBriefLink topic="The stories that mattered"/>
  </AppShell>;
}
