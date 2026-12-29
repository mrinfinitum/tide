import type {Metadata} from "next";
import {AppShell} from "@/components/layout/app-shell";
import Link from "next/link";
import {NewsBento,NewsEmpty,NewsFront,NewsLatest,hasNewsImage} from "@/components/news/news-desk";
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
  // The newest story with a publisher photo leads (if it is recent), the next photo story sits in the header, the
  // newest of the rest are stacked beside the lead, and the remainder follow in the reader's chosen order.
  const {lead,leadIsNewest,feature,next,rest:remaining}=deskFront(sortDeskRows(visible,"newest"),hasNewsImage,JUST_IN);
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
    {error&&<div className="mt-8 border-y hairline bg-surface px-5 py-6"><p className="font-medium">News data could not be loaded.</p><p className="mt-1 text-sm text-muted">{error}</p></div>}
    {!lead?<div className="mt-8"><NewsEmpty/></div>:<>
      {page===1&&<NewsFront lead={lead} leadIsNewest={leadIsNewest} next={next} now={now.getTime()}/>}
      <NewsLatest groups={groupDeskRows(shown,filters.sort)} now={now.getTime()} filters={filters} count={`${visible.length} ${visible.length===1?"story":"stories"} shown${rows.length>=NEWS_DESK_LIMIT?` (the newest ${NEWS_DESK_LIMIT})`:""}${pages>1?` · page ${page} of ${pages}`:""}`}>
        {pages>1&&<nav aria-label="Pages" className="mt-10 flex items-center justify-between gap-4 border-t hairline pt-6">
          {page>1?<Link href={pageHref(page-1)} className="pill">← Newer</Link>:<span/>}
          <p className="meta">Page {page} of {pages}</p>
          {page<pages?<Link href={pageHref(page+1)} className="pill">Older →</Link>:<span/>}
        </nav>}
      </NewsLatest>
    </>}
    <p className="mt-5 px-1 text-xs leading-5 text-muted">Each story opens a page with its summary and tags, and links to the original publisher. Photos are the ones each publisher attached in its own feed, shown here in one blue tint so pictures from many publishers read as a set; hover one, or open the story, to see its own colours. Publisher photos are rare, so the newest story with one from the last 36 hours leads, and says so when a newer story without a photo comes next. Stories without a photo are set in type, marked “No photo”, never with a stand-in picture. {tagger.kind==="claude"?"Summaries come from the source or from Claude’s neutral one-line summary. Tags are machine-generated and can be wrong; open a story to see why it was tagged.":"Summaries come from the source. Tags come from free keyword rules that match phrases in the headline and summary. They miss context and can be wrong; open a story to see exactly which phrases matched."}</p>
  </AppShell>;
}
