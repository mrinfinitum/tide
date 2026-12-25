import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {NewsStory} from "@/components/news/news-desk";
import {AppShell} from "@/components/layout/app-shell";
import {splitHeadline} from "@/lib/headline";
import {currentTimeMs} from "@/lib/frontier/timeline";
import {loadStory} from "@/lib/threat/live";

export const dynamic="force-dynamic";

type Props={params:Promise<{id:string}>};

// Story pages restate other publishers' headlines with this site's tags, so they are kept out of search
// results; the news desk and the original articles are what should be found.
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {row}=await loadStory((await params).id);
  if(!row)return {title:"Story not found",robots:{index:false}};
  const {headline,publisher}=splitHeadline(row.title,row.sourceName);
  return {title:headline,description:`${publisher}: ${headline}. Summary, threat tags and a link to the original.`,robots:{index:false,follow:true}};
}

export default async function StoryPage({params}:Props){
  const {row,error}=await loadStory((await params).id);
  if(error)return <AppShell active="news"><div className="card p-6"><p className="font-medium">{error}</p><Link href="/news" className="text-link mt-3 inline-block">Back to the news desk</Link></div></AppShell>;
  if(!row)notFound();
  return <AppShell active="news">
    <Link href="/news" className="meta inline-flex items-center gap-1.5 px-1 pb-3 hover:text-ink">← News desk</Link>
    <NewsStory row={row} now={currentTimeMs()}/>
  </AppShell>;
}
