import type {Metadata} from "next";
import Link from "next/link";
import {FeedGrid,FeedStatus} from "@/components/future/feed-grid";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {loadFutureFeed} from "@/lib/future-feed/live";
import {FEED_TOPICS,SOURCE_LABELS,type FeedSource,type FeedTopic} from "@/lib/future-feed/sources";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {SHUFFLE} from "@/components/ui/card-shuffle";

export const metadata:Metadata=pageMetadata({title:"The 2045 feed",description:"A live feed of concept art, renders and photos of the future from NASA, Wikimedia Commons and Mastodon hashtags, each credited and linked to its source.",path:"/horizon-2045/feed"});

// Page views may refresh the feed after the response is sent (see lib/future-feed/live.ts).
export const maxDuration=60;

const SOURCES=Object.keys(SOURCE_LABELS) as FeedSource[];
const first=(value:string|string[]|undefined)=>Array.isArray(value)?value[0]:value;

export default async function FeedPage({searchParams}:{searchParams:Promise<{source?:string|string[];topic?:string|string[]}>}){
  const params=await searchParams;
  const rawSource=first(params.source),rawTopic=first(params.topic);
  const source=SOURCES.includes(rawSource as FeedSource)?rawSource as FeedSource:undefined;
  const topic=FEED_TOPICS.includes(rawTopic as FeedTopic)?rawTopic as FeedTopic:undefined;
  const feed=await loadFutureFeed({limit:72,source,topic});
  const asOfMs=Date.parse(feed.asOf);
  const total=Object.values(feed.counts).reduce((sum,count)=>sum+count,0);
  const href=(next:{source?:FeedSource;topic?:FeedTopic})=>{
    const query=new URLSearchParams();
    if(next.source)query.set("source",next.source);
    if(next.topic)query.set("topic",next.topic);
    const text=query.toString();
    return text?`/horizon-2045/feed?${text}`:"/horizon-2045/feed";
  };
  const shownSources=SOURCES.filter((key)=>feed.counts[key]);

  return <AppShell active="horizon">
    <JsonLd data={sectionGraph("/horizon-2045/feed","CollectionPage")}/>
    <PageHero collage="feed" tone="amber" eyebrow={`The 2045 feed · ${total.toLocaleString("en-US")} pictures`} title="The 2045 feed"
      lede={<p>Concept art, renders and photos of tomorrow&apos;s machines, gathered from open sources as they are posted. Each picture belongs to its maker; follow it to the original.</p>}
      note={<FeedStatus lastRunAt={feed.lastRun?.completedAt??null} stale={feed.stale} asOfMs={asOfMs}/>}/>

    <nav aria-label="Filter the feed" className="card mt-2 flex flex-col gap-2 px-4 py-3 md:px-6">
      <div className="flex flex-wrap gap-1.5">
        <Link scroll={false} transitionTypes={[SHUFFLE]} href={href({topic})} aria-current={!source?"true":undefined} className={`pill pill-sm ${!source?"pill-active":"text-muted"}`}>All sources</Link>
        {shownSources.map((key)=><Link scroll={false} transitionTypes={[SHUFFLE]} key={key} href={href({source:key,topic})} aria-current={source===key?"true":undefined} className={`pill pill-sm ${source===key?"pill-active":"text-muted"}`}>{SOURCE_LABELS[key]} <span className="mono">{feed.counts[key]}</span></Link>)}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Link scroll={false} transitionTypes={[SHUFFLE]} href={href({source})} aria-current={!topic?"true":undefined} className={`pill pill-sm ${!topic?"pill-active":"text-muted"}`}>Every topic</Link>
        {FEED_TOPICS.map((key)=><Link scroll={false} transitionTypes={[SHUFFLE]} key={key} href={href({source,topic:key})} aria-current={topic===key?"true":undefined} className={`pill pill-sm ${topic===key?"pill-active":"text-muted"}`}>{key}</Link>)}
      </div>
    </nav>

    <section className="pt-8" aria-label="Pictures">
      {feed.error?<p className="card p-6 text-muted">{feed.error}</p>:feed.items.length===0?<p className="card p-6 text-muted">{source||topic?"Nothing here yet for this filter.":"The first pictures are being gathered. They appear here within a few minutes."}</p>:<FeedGrid items={feed.items} asOfMs={asOfMs} eagerCount={4}/>}
    </section>

    <p className="meta mt-10 max-w-3xl leading-6">How this works: NASA images follow NASA&apos;s media guidelines, Commons files are kept only under free licenses (CC0, CC BY, CC BY-SA or public domain), and Mastodon posts are included only from people who have opted in to being discoverable and searchable, never replies, posts marked sensitive or posts with a content warning. A blocklist keeps out spam and adult content. A few posts are added by hand; each keeps its real date, is credited to the account that posted it and says what is not verified. Pictures are shown at a reduced size with credit and a link; the originals stay with their makers.</p>
  </AppShell>;
}
