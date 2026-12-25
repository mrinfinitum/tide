import type {Metadata} from "next";
import {AppShell} from "@/components/layout/app-shell";
import {PageHeader} from "@/components/layout/page-header";
import {NewsDeskList,NewsFilters} from "@/components/news/news-desk";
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
  return <AppShell active="news">
    <PageHeader eyebrow="AI threat news desk" title="News" description="Breaking stories across the AI industry, big tech, the arts, security, and policy, tagged for how they threaten people or systems." status={`${filters.view==="threats"?`${rows.length} threat-relevant stories this week`:`${rows.length} stories this week · ${classified} classified`}${feeds.stale?" · Feeds stale":""}`}/>
    <section className="pt-3">
      {error&&<div className="mb-8 border-y hairline bg-surface px-5 py-6"><p className="font-medium">News data could not be loaded.</p><p className="mt-1 text-sm text-muted">{error}</p></div>}
      <NewsFilters filters={filters}/>
      <p className="meta mt-8 mb-3 px-1">{visible.length} {visible.length===1?"story":"stories"} shown</p>
      <NewsDeskList rows={visible} now={now.getTime()}/>
      <p className="mt-5 text-xs leading-5 text-muted">Headlines link to the original publisher. {tagger.kind==="claude"?"Summaries come from the source or from Claude’s neutral one-line summary. Tags are machine-generated and can be wrong; open “Why” to see the reasoning.":"Summaries come from the source. Tags come from free keyword rules that match phrases in the headline and summary. They miss context and can be wrong; open “Why” to see exactly which phrases matched."}</p>
    </section>
  </AppShell>;
}
