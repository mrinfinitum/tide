import type {Metadata} from "next";
import {WeeklyBriefLink} from "@/components/layout/weekly-brief-link";
import {AppShell} from "@/components/layout/app-shell";
import {AiNewsFeed} from "@/components/ai/ai-news-feed";
import {loadAiIndustryNews} from "@/lib/data/providers/ai-news";
import {SectionHeading} from "@/components/ui/section-heading";
import Link from "next/link";
import {NewsCards,NewsEmpty,NewsFilters,NewsFront,NewsHeadlines} from "@/components/news/news-desk";
import {NEWS_DESK_LIMIT,loadNewsDeskData} from "@/lib/threat/live";
import {countTopics,deskPages,deskQuery,filterDeskRows,groupDeskRows,parseDeskFilters,sortDeskRows,splitDeskRows} from "@/lib/threat/news-desk";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {SpotlightStrip} from "@/components/news/spotlight-strip";
import {spotlightHref} from "@/lib/news/spotlight";
import {loadNewsSpotlights} from "@/lib/news/spotlight-store";

/** Story cards per page. */
const PAGE_SIZE=48;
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
  // Stories the classifier tagged as threat signals, plus launches from the frontier AI labs (lib/news/ai-launch.ts):
  // the feeds also carry shopping deals and other noise.
  const [{rows,volume,feeds,tagger,error},announcements,spotlights]=await Promise.all([loadNewsDeskData(now,{relevantOnly:true,withLaunches:true}),loadAiIndustryNews(),loadNewsSpotlights()]);
  // The title line and category counts cover every story the desk lists in the window; the list below holds only the newest NEWS_DESK_LIMIT.
  const counted=volume?volume.map((row)=>({...row,classification:{status:"classified",relevant:true,domains:row.domains,signals:row.signals}})):rows;
  const countedAll=volume!==null||rows.length<NEWS_DESK_LIMIT;
  const visible=filterDeskRows(rows,filters);
  // Stories linked straight to the publisher carry its photo and summary, so they make the cards; headline-only stories
  // found through Google News go in the compact list below them.
  const {full,headlines:headlineOnly}=splitDeskRows(visible);
  // The newest story leads with the next few beside it ("Also just in"), then the featured "In focus" story; the rest
  // are cards in the reader's chosen order.
  const [lead=null,...after]=sortDeskRows(full,"newest");
  const next=after.slice(0,JUST_IN);
  const rest=sortDeskRows(after.slice(JUST_IN),filters.sort);
  const [focus,...moreFocus]=spotlights;
  const headlines=sortDeskRows(headlineOnly,filters.sort);
  const pages=deskPages(rest.length,PAGE_SIZE,headlines.length,HEADLINES_PER_PAGE);
  const page=Number.isInteger(requestedPage)&&requestedPage>=1&&requestedPage<=pages?requestedPage:1;
  const shown=rest.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
  const listed=headlines.slice((page-1)*HEADLINES_PER_PAGE,page*HEADLINES_PER_PAGE);
  const pageHref=(target:number)=>{const base=deskQuery(filters,{});return target===1?`/news${base}`:`/news${base}${base?"&":"?"}page=${target}`;};
  return <AppShell active="news">
    <JsonLd data={sectionGraph("/news","CollectionPage")}/>
    <section>
      {/* The masthead: today's date and when the feeds last ran over a heavy rule, then the desk's name set big and
          heavy with what the window holds beside it. The update time comes from the last ingestion run, never a guess. */}
      <header className="px-1 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b-[3px] border-[var(--ink)] pb-2">
          <p className="mono text-[11px] tracking-[.08em] text-muted uppercase">{now.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric",timeZone:"America/Chicago"})}</p>
          {!error&&(feeds.stale
            ?<p className="text-[12px] font-semibold text-rust">Stale: the news feeds have missed a scheduled run.</p>
            :feeds.minutesSinceRun!==null&&<p className="mono inline-flex items-center gap-1.5 text-[11px] tracking-[.08em] text-muted uppercase"><span aria-hidden className="size-1.5 rounded-full bg-[#2f7fe0]"/>Feeds updated {feeds.minutesSinceRun<60?`${feeds.minutesSinceRun} min`:`${Math.round(feeds.minutesSinceRun/60)} h`} ago</p>)}
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h1 className="text-[clamp(2.9rem,8vw,6rem)] leading-[.88] font-black tracking-[-.045em]">News desk</h1>
          <p className="max-w-sm pb-1 text-[15px] leading-6 text-muted md:text-right">{error?"Temporarily down":<><span className="font-semibold text-ink">{counted.length.toLocaleString("en-US")}{countedAll?"":"+"} stories</span> from {new Set(counted.map((row)=>row.sourceName)).size} publishers in the last 7 days, each with its source and time.</>}</p>
        </div>
      </header>
      <NewsFilters filters={filters} counts={countTopics(counted)} total={counted.length}/>
      {error&&<div className="mt-2 border-y hairline bg-surface px-5 py-6"><p className="font-medium">{error}</p></div>}
      {/* The one featured section: the newest "In focus" story, checked against its sources, with the earlier ones as links. */}
      {page===1&&lead&&<div className="mt-2"><NewsFront lead={lead} next={next} now={now.getTime()}/></div>}
      {page===1&&focus&&<section aria-label="In focus" className="mt-2">
        <SpotlightStrip spotlight={focus}/>
        {moreFocus.length>0&&<p className="meta mt-3 px-1">Earlier in focus: {moreFocus.map((spotlight,index)=><span key={spotlight.slug}>{index>0&&<span aria-hidden> · </span>}<Link href={spotlightHref(spotlight.slug)} className="no-ext text-ink hover:underline">{spotlight.title}</Link></span>)}</p>}
      </section>}
      {!error&&<p className="meta mt-6 mb-3 px-1">{full.length} {full.length===1?"story":"stories"} from publishers’ own feeds{headlines.length>0?`, ${headlines.length} more ${headlines.length===1?"headline":"headlines"}`:""}{rows.length>=NEWS_DESK_LIMIT?` (the newest ${NEWS_DESK_LIMIT})`:""}</p>}
      {!lead&&headlines.length===0?(error?null:<NewsEmpty/>):<div className="space-y-2">
        <NewsCards groups={groupDeskRows(shown,filters.sort)} now={now.getTime()}/>
        <NewsHeadlines rows={listed} now={now.getTime()} start={(page-1)*HEADLINES_PER_PAGE}/>
        {pages>1&&<nav aria-label="Pages" className="flex items-center justify-between gap-4 px-1 pt-6">
          {page>1?<Link href={pageHref(page-1)} className="pill">← Newer</Link>:<span/>}
          <p className="meta">Page {page} of {pages}</p>
          {page<pages?<Link href={pageHref(page+1)} className="pill">Older →</Link>:<span/>}
        </nav>}
      </div>}
    <p className="mt-5 text-xs leading-5 text-muted">Each story opens a page with its summary and tags, and links to the original publisher. Photos are the ones each publisher attached in its own feed, shown at a smaller size. Stories without one are shown as text alone, never with a stand-in picture. Stories found through Google News come with a headline and nothing else, so they are listed under More headlines. {tagger.kind==="claude"?"Summaries come from the source or from Claude’s neutral one-line summary. Tags are machine-generated and can be wrong; open a story to see why it was tagged.":"Summaries come from the source. Tags come from free keyword rules that match phrases in the headline and summary. They miss context and can be wrong; open a story to see exactly which phrases matched."}</p>
    </section>
    {page===1&&<section className="page-section" id="from-the-companies"><SectionHeading eyebrow="From the companies" title="What the AI companies are announcing"/><AiNewsFeed items={announcements}/><p className="meta mt-4 px-1">Posts and pictures come directly from the OpenAI, Google AI, Microsoft AI and NVIDIA news feeds; OpenAI&rsquo;s feed sends no pictures. These are the companies&rsquo; own announcements, not Frontier Drift&rsquo;s view.</p></section>}
    <WeeklyBriefLink topic="The stories that mattered"/>
  </AppShell>;
}
