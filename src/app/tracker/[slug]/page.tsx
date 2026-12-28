import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {AppShell} from "@/components/layout/app-shell";
import {entityImage} from "@/components/frontier/entity-avatar";
import {ENTITY_GROUPS,entityBySlug,groupHue} from "@/lib/frontier/entities";
import {newsSections} from "@/lib/frontier/entity-news";
import {loadEntityNews} from "@/lib/frontier/entity-live";
import {entityProfile} from "@/lib/frontier/entity-profiles";
import {CURATED_GALLERY} from "@/lib/frontier/curated-gallery";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {entityGraph} from "@/lib/frontier/structured-data";
import {EntityNewsDays} from "@/components/tracker/entity-news-days";
import {CompanyFinancials} from "@/components/tracker/company-financials";
import {SharePrice} from "@/components/tracker/share-price";
import {loadShareQuote} from "@/lib/data/providers/finnhub";
import {CryptoPrice} from "@/components/tracker/crypto-price";
import {loadPriceHistory} from "@/lib/data/providers/coinmetrics-prices";
import {CRYPTO_ASSETS,listingFor} from "@/lib/frontier/entity-markets";
import {FINANCIALS_RETRIEVED_AT,financialsFor} from "@/lib/frontier/entity-financials";
import {ModelFactsCard} from "@/components/tracker/model-facts";
import {modelFactsFor} from "@/lib/frontier/model-facts";
import {FeaturedEssays} from "@/components/columns/featured-essays";
import {essaysBy} from "@/lib/columns/featured-essays";

type Params={params:Promise<{slug:string}>};
export const dynamic="force-dynamic";

export async function generateMetadata({params}:Params):Promise<Metadata>{
  const entity=entityBySlug((await params).slug);
  if(!entity)return {title:"Not tracked"};
  const profile=entityProfile(entity.slug);
  return pageMetadata({
    title:`${entity.name} · Tracker`,
    description:`${entity.name}${(entity.description??profile?.description)?` (${entity.description??profile?.description})`:""}: every headline naming them in the last 90 days, with sources, plus a public profile and Commons media.`,
    path:`/tracker/${entity.slug}`,
  });
}

const credit=(m:{artist:string;license:string})=>`${m.artist} · ${m.license}`;
// Images show only when chosen by hand (src/lib/frontier/curated-gallery.ts): matched by name, they too often
// show the wrong thing.
/** Videos are gathered by name like the images were, and have not been checked by hand: off until they are. */
const SHOW_VIDEOS=false;

export default async function EntityPage({params}:Params){
  const entity=entityBySlug((await params).slug);
  if(!entity)notFound();
  const profile=entityProfile(entity.slug);
  const image=entityImage(entity.slug);
  const group=ENTITY_GROUPS.find((g)=>g.key===entity.group);
  const news=await loadEntityNews(entity);
  const peak=Math.max(1,...news.series.map((b)=>b.count));
  const unit=news.bucketDays===1?"day":"week";
  const since=news.collectedFrom?new Date(news.collectedFrom).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}):null;
  const sections=newsSections(news.stories.slice(0,240),{perDay:7});
  const related=(entity.related??[]).map(entityBySlug).filter((e)=>e!==undefined);
  const listing=listingFor(entity.slug);
  const financials=listing?financialsFor(listing.listing.ticker):null;
  const quote=listing?await loadShareQuote(listing.listing.ticker):null;
  const crypto=CRYPTO_ASSETS[entity.slug];
  const cryptoHistory=crypto?await loadPriceHistory(crypto.asset):null;
  const now=new Date();
  const modelFacts=modelFactsFor(entity.slug);
  const gallery=(CURATED_GALLERY[entity.slug]??[]).flatMap((file)=>profile?.images.filter((img)=>img.src.endsWith(`/${file}`))??[]);

  return <AppShell active="tracker">
    <JsonLd data={entityGraph(entity,profile,image?.src)}/>
    <div className={groupHue(entity.group)}>
    <header className="glow-panel glow-soft glow-hue hero-frame grid gap-10 rounded-panel px-6 pt-8 pb-10 md:px-12 md:pt-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
      <div>
        <nav aria-label="Breadcrumb" className="eyebrow"><Link href="/tracker" className="hover:text-ink">Tracker</Link> <span aria-hidden>/</span> <Link href={`/tracker?group=${entity.group}`} className="inline-flex items-center gap-1.5 hover:text-ink"><span aria-hidden className="hue-dot h-1.5 w-1.5 rounded-full"/>{group?.title}</Link></nav>
        <div className="mt-6 flex items-center gap-5">
          {image?.kind==="portrait"
            // eslint-disable-next-line @next/next/no-img-element -- pre-sized self-hosted thumbnail
            ?<img src={image.src} alt="" width={88} height={88} className="size-20 shrink-0 rounded-full bg-raised object-cover object-top md:size-24"/>
            :image?.kind==="logo"
              // eslint-disable-next-line @next/next/no-img-element -- pre-sized self-hosted thumbnail
              ?<span className="flex h-20 w-28 shrink-0 items-center justify-center rounded-inner bg-white p-3 md:h-24 md:w-32"><img src={image.src} alt="" width={image.width} height={image.height} className="max-h-full w-full object-contain"/></span>
              :null}
          <div className="min-w-0">
            <h1 className="display text-[clamp(2.2rem,5vw,4.2rem)] leading-[1]">{entity.name}</h1>
            {(entity.description??profile?.description)&&<p className="mt-2 text-lg text-muted first-letter:uppercase">{entity.description??profile?.description}</p>}
          </div>
        </div>
        {entity.context&&<p className="mt-6 max-w-xl leading-7 text-muted">{entity.context.text} <a href={entity.context.source} target="_blank" rel="noreferrer" className="text-link">{entity.context.publisher}, {entity.context.published}</a></p>}
        <nav aria-label="Elsewhere" className="mt-6 flex flex-wrap gap-1.5">
          {entity.page&&<Link href={entity.page.href} className="pill pill-sm pill-active">{entity.page.label}</Link>}
          {profile?.summary&&<a href={profile.summary.url} target="_blank" rel="noreferrer" className="pill pill-sm">Wikipedia</a>}
          {profile?.website&&<a href={profile.website} target="_blank" rel="noreferrer" className="pill pill-sm">Official site</a>}
          {profile&&<a href={`https://www.wikidata.org/wiki/${profile.wikidata}`} target="_blank" rel="noreferrer" className="pill pill-sm">Wikidata</a>}
          {profile?.commonsCategory&&<a href={`https://commons.wikimedia.org/wiki/Category:${encodeURIComponent(profile.commonsCategory.replace(/ /g,"_"))}`} target="_blank" rel="noreferrer" className="pill pill-sm">Commons</a>}
        </nav>
      </div>
      <figure className="self-start lg:pt-[3.25rem]">
        <div className="flex items-end gap-8">
          <p><span className="number hue-text block text-[clamp(3rem,6vw,5rem)] leading-none">{news.error?"—":news.stories.length}</span><span className="mt-2 block text-sm text-muted">{since?"headlines stored so far":`headlines, last ${news.windowDays} days`}</span></p>
          <p><span className="number block text-[clamp(2rem,3.5vw,3rem)] leading-none">{news.error?"—":news.lastWeek}</span><span className="mt-2 block text-sm text-muted">this week</span></p>
        </div>
        {!news.error&&news.series.length>0&&<>
          <div aria-hidden className="mt-6 flex h-24 items-end gap-1">{news.series.map((b)=><span key={b.start} title={`${unit==="day"?"":"Week of "}${b.start}: ${b.count}`} className="hue-dot flex-1 rounded-t-[3px]" style={{height:b.count?`${8+92*b.count/peak}%`:"2px",opacity:b.count?1:.35}}/>)}</div>
          <figcaption className="mono mt-2 flex justify-between text-[11px] text-muted"><span>{news.series[0].start}</span><span>Headlines per {unit}</span><span>{unit==="day"?"today":"this week"}</span></figcaption>
          <p className="sr-only">Headlines per {unit}: {news.series.map((b)=>`${unit==="day"?"":"week of "}${b.start}, ${b.count}`).join("; ")}.</p>
        </>}
        <p className={`meta mt-3 ${news.feeds.stale||news.error?"!text-rust":""}`}>{news.error?"News is unavailable right now; nothing is shown in its place.":news.feeds.stale?"Stale: news feeds have missed a scheduled run.":`Keyword matches over stored headlines. Mentions, not sentiment.${since?` Collection began ${since}; older stories are those the feeds still listed then, so counts before it are incomplete.`:""}`}</p>
      </figure>
    </header>

    {profile&&(profile.summary||profile.facts.length>0)&&<section aria-labelledby="profile" className="mt-2 card grid gap-8 p-6 md:p-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-14">
      <div>
        <p className="eyebrow kicker">Public profile</p>
        <h2 id="profile" className="h-section mt-3">About {entity.name}</h2>
        {profile.summary?<>
          <p className="mt-4 max-w-2xl text-[16px] leading-7">{profile.summary.text}</p>
          <p className="meta mt-4">From <a href={profile.summary.url} target="_blank" rel="noreferrer" className="text-link">Wikipedia, “{profile.summary.title}”</a>, <a href={profile.summary.licenseUrl} target="_blank" rel="noreferrer" className="text-link">{profile.summary.license}</a> · retrieved {profile.summary.retrievedAt.slice(0,10)} · <span className="mono" title={profile.summary.sha256}>sha256 {profile.summary.sha256.slice(0,10)}…</span></p>
        </>:<p className="mt-4 text-muted">No English Wikipedia article is linked from Wikidata.</p>}
      </div>
      {profile.facts.length>0&&<div>
        {/* Its own heading lines the facts up with the summary beside it, instead of floating above it. */}
        <p className="eyebrow kicker">Key facts</p>
        <div className="h-section invisible mt-3 hidden lg:block" aria-hidden>About</div>
        <dl className="mt-4 divide-y divide-[var(--line)] border-y hairline text-[15px]">{profile.facts.map((fact)=><div key={fact.label} className="flex justify-between gap-6 py-2">
          <dt className="text-muted">{fact.label}</dt><dd className="text-right">{fact.value}</dd>
        </div>)}</dl>
        <p className="meta mt-3">Facts from <a href={`https://www.wikidata.org/wiki/${profile.wikidata}`} target="_blank" rel="noreferrer" className="text-link">Wikidata {profile.wikidata}</a> (CC0) · retrieved {profile.retrievedAt.slice(0,10)}</p>
      </div>}
    </section>}

    {modelFacts&&<div className="mt-2"><ModelFactsCard item={modelFacts} now={now}/></div>}
    {crypto&&cryptoHistory&&<div className="mt-2"><CryptoPrice history={cryptoHistory} name={crypto.name} now={now}/></div>}
    {listing&&quote&&<div className="mt-2"><SharePrice quote={quote} link={listing} entityName={entity.name} now={now}/></div>}
    {listing&&financials&&<div className="mt-2"><CompanyFinancials company={financials} link={listing} entityName={entity.name} retrievedAt={FINANCIALS_RETRIEVED_AT} now={now} introAbove={Boolean(quote)}/></div>}

    <FeaturedEssays essays={essaysBy(entity.slug)} id="essays" title={`Essays by ${entity.name}`} note="In their own words, on their own site. Picked by hand; each summary is ours." showAuthor={false}/>

    {gallery.length>0&&<section aria-labelledby="images" className="pt-12">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3 px-1"><h2 id="images" className="h-section">Images</h2><p className="meta">Chosen by hand from Wikimedia Commons. Select an image for its source and license.</p></div>
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">{gallery.map((img)=><li key={img.src}>
        {/* Every photo fills the same 4:3 frame, cropped from just above center so faces stay in view; never stretched. */}
        <a href={img.sourcePage} target="_blank" rel="noreferrer" className="no-ext group flex h-full flex-col overflow-hidden rounded-inner bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element -- self-hosted, pre-sized WebP */}
          <span className="block aspect-[4/3] overflow-hidden bg-raised"><img src={img.src} alt={img.caption} width={img.width} height={img.height} loading="lazy" className="block size-full object-cover object-[50%_25%] transition-transform duration-500 group-hover:scale-[1.03]"/></span>
          <span className="block px-3.5 py-3"><span className="line-clamp-2 min-h-10 text-[13px] leading-5">{img.caption}</span><span className="meta mt-1 block truncate">{credit(img)}<span aria-hidden className="ext-icon"/></span></span>
        </a>
      </li>)}</ul>
    </section>}

    {SHOW_VIDEOS&&<section aria-labelledby="videos" className="pt-12">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3 px-1"><h2 id="videos" className="h-section">Videos</h2>{profile?.videos.length?<p className="meta">Streamed from Wikimedia Commons only when you press play.</p>:null}</div>
      {!profile?.videos.length?<p className="card p-6 text-muted">No freely licensed videos of {entity.name} are on Wikimedia Commons yet.</p>
      :<ul className="grid gap-2 md:grid-cols-2">{profile.videos.map((video)=><li key={video.url} className="card overflow-hidden">
        <video controls preload="none" poster={video.poster??undefined} className="aspect-video w-full bg-black">
          <source src={video.url} type={video.mime}/>
          Your browser cannot play this video. <a href={video.sourcePage} target="_blank" rel="noreferrer">Open it on Wikimedia Commons</a>.
        </video>
        <div className="p-4"><p className="line-clamp-2 text-[14px] leading-6">{video.caption}</p><p className="meta mt-1"><a href={video.sourcePage} target="_blank" rel="noreferrer" className="text-link">{credit(video)}</a></p></div>
      </li>)}</ul>}
    </section>}

    <section aria-labelledby="news" className="pt-12">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3 px-1"><h2 id="news" className="h-section">In the news</h2><p className="meta">{news.error||!news.stories.length?"":`${news.stories.length} headlines naming ${entity.name}, ${since?`stored since ${since}`:`last ${news.windowDays} days`}${news.stories.length>240?" · newest 240 shown":""}${news.truncated?" · the busiest names may be cut short":""}`}</p></div>
      {news.error?<p className="card p-6 text-rust">News is unavailable right now.</p>
        :sections.recent.length===0?<p className="card p-6 text-muted">No stored headlines name {entity.name} {since?`since collection began on ${since}`:`in the last ${news.windowDays} days`}.</p>
        :<>
          <EntityNewsDays days={sections.recent}/>
          {sections.olderCount>0&&<details className="group mt-3">
            <summary className="pill inline-flex cursor-pointer list-none text-muted hover:text-ink">Older headlines ({sections.olderCount})</summary>
            <div className="mt-3"><EntityNewsDays days={sections.older}/></div>
          </details>}
        </>}
    </section>

    {related.length>0&&<section aria-labelledby="related" className="pt-12">
      <h2 id="related" className="eyebrow mb-3 px-1">Related</h2>
      <ul className="flex flex-wrap gap-2">{related.map((other)=><li key={other.slug}><Link href={`/tracker/${other.slug}`} className={`pill ${groupHue(other.group)} inline-flex items-center gap-2`}><span aria-hidden className="hue-dot h-2 w-2 rounded-full"/>{other.name}</Link></li>)}</ul>
    </section>}

    {(gallery.length>0||image)&&<details className="group mt-12 card p-5 md:p-6">
      <summary className="meta cursor-pointer list-none hover:text-ink"><span aria-hidden className="mr-2 inline-block transition-transform group-open:rotate-90">›</span>{gallery.length?"Image credits":"Image credit"}</summary>
      <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-[13px] text-muted sm:grid-cols-2">
        {image&&<li><a className="text-link hover:text-ink" href={image.sourcePage} target="_blank" rel="noreferrer">{image.file}</a> · {image.artist} · {image.license} · retrieved {image.retrievedAt.slice(0,10)}</li>}
        {gallery.map((m)=><li key={m.sourcePage}><a className="text-link hover:text-ink" href={m.sourcePage} target="_blank" rel="noreferrer">{m.file}</a> · {m.artist} · {m.licenseUrl?<a className="text-link hover:text-ink" href={m.licenseUrl} target="_blank" rel="noreferrer">{m.license}</a>:m.license} · retrieved {m.retrievedAt.slice(0,10)}</li>)}
      </ul>
      <p className="meta mt-3">Logos are trademarks of their owners, shown only to identify them. Nothing here implies endorsement.</p>
    </details>}
    </div>
  </AppShell>;
}
