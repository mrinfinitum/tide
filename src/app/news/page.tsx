import type {Metadata} from "next";
import {WeeklyBriefLink} from "@/components/layout/weekly-brief-link";
import {AppShell} from "@/components/layout/app-shell";
import {AiNewsFeed} from "@/components/ai/ai-news-feed";
import {loadAiIndustryNews} from "@/lib/data/providers/ai-news";
import {SectionHeading} from "@/components/ui/section-heading";
import Link from "next/link";
import {NewsBento,NewsCards,NewsEmpty,NewsFront,NewsHeadlines,NewsSort,hasNewsImage} from "@/components/news/news-desk";
import {NEWS_DESK_LIMIT,loadNewsDeskData} from "@/lib/threat/live";
import {countTopics,dailyVolume,deskFront,deskPages,deskQuery,filterDeskRows,groupDeskRows,parseDeskFilters,sortDeskRows,splitDeskRows} from "@/lib/threat/news-desk";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {SpotlightPanel} from "@/components/news/spotlight-panel";
import {loadSpotlightNews} from "@/lib/news/spotlight-live";
import {NVIDIA_FRONTIER_MODELS,PENROSE_CONSCIOUSNESS} from "@/lib/news/spotlights";

/** Story cards per page, after the lead. */
const PAGE_SIZE=45;
/** Stories listed beside the lead. */
const JUST_IN=3;
/** Headline-only stories listed per page, below the cards. */
const HEADLINES_PER_PAGE=40;

export const metadata:Metadata=pageMetadata({title:"News desk",description:"Stories behind the threat index, each with its source, publication time and how it was tagged.",path:"/news"});

export const dynamic="force-dynamic";

export default async function NewsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams;
  const filters=parseDeskFilters(params);
  const requestedPage=Number(Array.isArray(params.page)?params.page[0]:params.page);
  const now=new Date();
  // Only stories the classifier tagged as threat signals: the feeds also carry shopping deals and other noise.
  const [{rows,feeds,tagger,error},announcements,spotlight,mindSpotlight]=await Promise.all([loadNewsDeskData(now,{relevantOnly:true}),loadAiIndustryNews(),loadSpotlightNews(NVIDIA_FRONTIER_MODELS,now,4),loadSpotlightNews(PENROSE_CONSCIOUSNESS,now,4)]);
  const visible=filterDeskRows(rows,filters);
  // Stories linked straight to the publisher carry its photo and summary, so they make the cards; headline-only stories
  // found through Google News go in the compact list below them.
  const {full,headlines:headlineOnly}=splitDeskRows(visible);
  // The newest story leads with the next few beside it ("Also just in"); the newest recent photo story after it sits in
  // the header; the rest follow in the reader's chosen order.
  const {lead,feature,next,rest:remaining}=deskFront(sortDeskRows(full,"newest"),hasNewsImage,JUST_IN,false);
  const rest=sortDeskRows(remaining,filters.sort);
  const headlines=sortDeskRows(headlineOnly,filters.sort);
  const pages=deskPages(rest.length,PAGE_SIZE,headlines.length,HEADLINES_PER_PAGE);
  const page=Number.isInteger(requestedPage)&&requestedPage>=1&&requestedPage<=pages?requestedPage:1;
  const shown=rest.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
  const listed=headlines.slice((page-1)*HEADLINES_PER_PAGE,page*HEADLINES_PER_PAGE);
  const pageHref=(target:number)=>{const base=deskQuery(filters,{});return target===1?`/news${base}`:`/news${base}${base?"&":"?"}page=${target}`;};
  return <AppShell active="news">
    <JsonLd data={sectionGraph("/news","CollectionPage")}/>
    <NewsBento eyebrow={`${rows.length.toLocaleString("en-US")}${rows.length>=NEWS_DESK_LIMIT?"+":""} stories · ${new Set(rows.map((row)=>row.sourceName)).size} publishers · last 7 days`}
      lede={<p>Stories across the AI industry, big tech, the arts, security and policy, each with its publisher and time, tagged for how it threatens people or systems.</p>}
      note={feeds.stale?"Stale: the news feeds have missed a scheduled run.":undefined}
      filters={filters} counts={countTopics(rows)} total={rows.length} days={rows.length>0?dailyVolume(rows,now):[]} feature={feature} now={now.getTime()}/>
    <section className="pt-8">
      {error&&<div className="mb-8 border-y hairline bg-surface px-5 py-6"><p className="font-medium">News data could not be loaded.</p><p className="mt-1 text-sm text-muted">{error}</p></div>}
      {/* A developing story, checked against its sources, above the day's feed. */}
      {page===1&&<div className="mb-10 [&>section]:!pt-0"><SpotlightPanel spotlight={NVIDIA_FRONTIER_MODELS} rows={spotlight.rows} error={spotlight.error} now={now.getTime()}/></div>}
      {page===1&&<div className="mb-10 [&>section]:!pt-0"><SpotlightPanel spotlight={PENROSE_CONSCIOUSNESS} rows={mindSpotlight.rows} error={mindSpotlight.error} now={now.getTime()}/></div>}
      <NewsSort filters={filters}/>
      <p className="meta mt-6 mb-3 px-1">{full.length} {full.length===1?"story":"stories"} from publishers’ own feeds{headlines.length>0?`, ${headlines.length} more ${headlines.length===1?"headline":"headlines"}`:""}{rows.length>=NEWS_DESK_LIMIT?` (the newest ${NEWS_DESK_LIMIT})`:""}</p>
      {!lead&&headlines.length===0?<NewsEmpty/>:<div className="space-y-2">
        {page===1&&lead&&<NewsFront lead={lead} next={next} now={now.getTime()}/>}
        <NewsCards groups={groupDeskRows(shown,filters.sort)} now={now.getTime()}/>
        <NewsHeadlines rows={listed} now={now.getTime()} start={(page-1)*HEADLINES_PER_PAGE}/>
        {pages>1&&<nav aria-label="Pages" className="flex items-center justify-between gap-4 px-1 pt-6">
          {page>1?<Link href={pageHref(page-1)} className="pill">← Newer</Link>:<span/>}
          <p className="meta">Page {page} of {pages}</p>
          {page<pages?<Link href={pageHref(page+1)} className="pill">Older →</Link>:<span/>}
        </nav>}
      </div>}
    <p className="mt-5 text-xs leading-5 text-muted">Each story opens a page with its summary and tags, and links to the original publisher. Photos are the ones each publisher attached in its own feed, shown at a smaller size; the one in the header is shown in a blue tint. Stories without one are shown as text alone, never with a stand-in picture. Stories found through Google News come with a headline and nothing else, so they are listed under More headlines. {tagger.kind==="claude"?"Summaries come from the source or from Claude’s neutral one-line summary. Tags are machine-generated and can be wrong; open a story to see why it was tagged.":"Summaries come from the source. Tags come from free keyword rules that match phrases in the headline and summary. They miss context and can be wrong; open a story to see exactly which phrases matched."}</p>
    </section>
    {page===1&&<section className="page-section" id="from-the-companies"><SectionHeading eyebrow="From the companies" title="What the AI companies are announcing"/><AiNewsFeed items={announcements}/><p className="meta mt-4 px-1">Posts and pictures come directly from the OpenAI, Google AI, Microsoft AI and NVIDIA news feeds; OpenAI&rsquo;s feed sends no pictures. These are the companies&rsquo; own announcements, not Frontier Drift&rsquo;s view.</p></section>}
    <WeeklyBriefLink topic="The stories that mattered"/>
  </AppShell>;
}
