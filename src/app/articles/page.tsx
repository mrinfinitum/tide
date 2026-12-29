import {FEATURED_ESSAYS} from "@/lib/columns/featured-essays";
import {articleList} from "@/lib/columns/article-list";
import {FilterLink} from "@/components/ui/card-shuffle";
import type {Metadata} from "next";
import Link from "next/link";
import {ArticleCards,WriterAvatars} from "@/components/columns/column-cards";
import {photoCredits} from "@/lib/columns/photos";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {loadColumns} from "@/lib/columns/live";
import {COLUMN_STANCES,COLUMN_WRITERS,EXCERPT_WORDS,STANCE_LABELS,STANCE_NOTES,columnWriter,type ColumnStance} from "@/lib/columns/writers";
import {feedAge} from "@/lib/future-feed/format";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Articles",description:"Essays and newsletters about AI from writers across the argument, from skeptics to builders, each linked to the writer's own site.",path:"/articles"});

// Page views may refresh the columns after the response is sent (see lib/columns/live.ts).
export const maxDuration=60;

const first=(value:string|string[]|undefined)=>Array.isArray(value)?value[0]:value;

export default async function ColumnsPage({searchParams}:{searchParams:Promise<{stance?:string|string[];writer?:string|string[]}>}){
  const params=await searchParams;
  const rawStance=first(params.stance),rawWriter=first(params.writer);
  const writer=rawWriter&&columnWriter(rawWriter)?rawWriter:undefined;
  const stance=!writer&&COLUMN_STANCES.includes(rawStance as ColumnStance)?rawStance as ColumnStance:undefined;
  // Up to four of each writer's newest columns (all of one writer's when filtered to them), then one list with the
  // essays, newest first.
  const page=await loadColumns({limit:writer?40:COLUMN_WRITERS.length*4,perWriter:writer?40:4,stance,writer});
  const asOfMs=Date.parse(page.asOf);
  const articles=articleList(page.items,FEATURED_ESSAYS,{stance,writer,asOfIso:page.asOf}).slice(0,48);
  const chosen=writer?columnWriter(writer):undefined;
  const pill=(href:string,active:boolean,label:string)=><FilterLink key={href} href={href} aria-current={active?"true":undefined} className={`pill pill-sm ${active?"pill-active":"text-muted"}`}>{label}</FilterLink>;

  return <AppShell active="articles">
    <JsonLd data={sectionGraph("/articles","CollectionPage")}/>
    <PageHero collage="articles" tone="violet" eyebrow={`Articles · ${COLUMN_WRITERS.length} writers · opinion, not reporting`} title="Articles"
      lede={<p>What the people building AI and the people who write about it are arguing this week, from lab leaders to skeptics. Each card is a short excerpt; the article itself is on the writer&apos;s own site.</p>}
      note={<span className="meta block">{page.stale?<span className="!text-rust">Stale: </span>:null}{page.lastRun?.completedAt?`Feeds checked ${feedAge(page.lastRun.completedAt,asOfMs)}`:"Feeds not checked yet"}</span>}/>

    <nav aria-label="Filter articles" className="card mt-2 flex flex-col gap-2 px-4 py-3 md:px-6">
      <div className="flex flex-wrap gap-1.5">
        {pill("/articles",!stance&&!writer,"Every view")}
        {COLUMN_STANCES.map((key)=>pill(`/articles?stance=${key}`,stance===key,STANCE_LABELS[key]))}
      </div>
      {(stance||chosen)&&<p className="text-[13px] leading-6 text-muted">{chosen?<>Articles by {chosen.name}, from <a href={chosen.site} target="_blank" rel="noopener" className="text-link">{chosen.publication}</a>. <FilterLink href="/articles" className="hover:text-ink">Show everyone ×</FilterLink></>:STANCE_NOTES[stance as ColumnStance]}</p>}
    </nav>

    <section className="pt-2" aria-label="Articles, newest first">
      {page.error&&<p className="card mb-2 p-6 text-muted">{page.error}</p>}
      {articles.length===0?(!page.error&&<p className="card p-6 text-muted">No article here yet. New ones appear within a few minutes of being posted.</p>)
        :<ArticleCards items={articles} asOfMs={asOfMs}/>}
    </section>

    <section className="pt-14" aria-labelledby="writers">
      <h2 id="writers" className="h-section px-1">Who we read</h2>
      <p className="mt-2 max-w-2xl px-1 leading-7 text-muted">Chosen to cover the argument, not because Frontier Drift agrees with them.</p>
      <div className="mt-6 grid gap-6 px-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">{COLUMN_STANCES.map((key)=><div key={key}>
        <h3 className="eyebrow text-ink">{STANCE_LABELS[key]}</h3>
        <p className="mt-1 text-[13px] leading-5 text-muted">{STANCE_NOTES[key]}</p>
        <ul className="mt-3 space-y-2.5 text-[14px]">{COLUMN_WRITERS.filter((w)=>w.stance===key).map((w)=><li key={w.key} className="flex items-center gap-3"><WriterAvatars writer={w} size="h-9 w-9"/><span className="min-w-0"><Link href={`/articles?writer=${w.key}`} className="hover:underline">{w.name}</Link> <span className="text-muted">· {w.publication}</span></span></li>)}</ul>
      </div>)}</div>
    </section>

    <p className="meta mt-12 max-w-3xl px-1 leading-6">How this works: articles come from each writer&apos;s public RSS feed, checked through the day. The site shows the headline, the date and at most {EXCERPT_WORDS} words of the writer&apos;s own summary, then links to the full article. It never copies the rest, and nothing from behind a paywall. Columns are opinion and are kept apart from the verified records and the news desk. Writers can ask to be removed.</p>
    <p className="meta mt-4 max-w-3xl px-1 leading-6">Photos from Wikimedia Commons: {photoCredits(COLUMN_WRITERS).map((photo,index)=><span key={photo.wikidata}>{index>0?"; ":""}{photo.name} by {photo.artist} (<a href={photo.sourcePage} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">{photo.license}</a>)</span>)}. Writers without an openly licensed photo are shown by initial.</p>
  </AppShell>;
}
