import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {AppShell} from "@/components/layout/app-shell";
import {SpotlightPanel} from "@/components/news/spotlight-panel";
import {pageMetadata} from "@/lib/frontier/seo";
import {spotlightHref} from "@/lib/news/spotlight";
import {loadSpotlightNews} from "@/lib/news/spotlight-live";
import {loadSpotlight} from "@/lib/news/spotlight-store";

export const dynamic="force-dynamic";

type Props={params:Promise<{slug:string}>};

export async function generateMetadata({params}:Props):Promise<Metadata>{
  const spotlight=await loadSpotlight((await params).slug);
  if(!spotlight)return {title:"Story not found",robots:{index:false}};
  return pageMetadata({title:spotlight.title,description:spotlight.lede,path:spotlightHref(spotlight.slug)});
}

/** One "In focus" story in full: what is reported, what is only claimed, each with its source, and the coverage. */
export default async function SpotlightPage({params}:Props){
  const spotlight=await loadSpotlight((await params).slug);
  if(!spotlight)notFound();
  const now=new Date();
  const {rows,error}=await loadSpotlightNews(spotlight,now,6);
  return <AppShell active="news">
    <Link href="/news" className="meta inline-flex items-center gap-1.5 px-1 pb-3 hover:text-ink">← News desk</Link>
    <div className="[&>section]:!pt-0"><SpotlightPanel spotlight={spotlight} rows={rows} error={error} now={now.getTime()}/></div>
  </AppShell>;
}
