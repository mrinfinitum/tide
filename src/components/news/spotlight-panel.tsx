import Link from "next/link";
import {SectionHeading} from "@/components/ui/section-heading";
import {StoryCard,StoryGrid} from "@/components/news/news-desk";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {entityBySlug} from "@/lib/frontier/entities";
import {claimCounts,spotlightTopic,type ClaimStatus,type Spotlight} from "@/lib/news/spotlight";
import {CATEGORY_DEFINITIONS} from "@/lib/threat/taxonomy";

const STATUS_LABEL:Record<ClaimStatus,string>={reported:"Reported",unverified:"Unverified"};

const shortDate=(iso:string)=>new Date(`${iso.slice(0,10)}T12:00:00Z`).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});

/** One developing story: what is reported, what is only claimed, and the coverage, each with its source and date. */
export function SpotlightPanel({spotlight,rows,error,now,index,aside}:{spotlight:Spotlight;rows:NewsDeskRow[];error:string|null;now:number;index?:string;aside?:React.ReactNode}){
  const counts=claimCounts(spotlight);
  return <section id={`spotlight-${spotlight.slug}`} aria-label={spotlight.title} className="page-section scroll-mt-24">
    <SectionHeading index={index} eyebrow={`${spotlight.eyebrow} · ${spotlightTopic(spotlight,CATEGORY_DEFINITIONS)}`} title={spotlight.title} aside={aside}/>
    <div className="card p-6 md:p-8">
      <p className="max-w-3xl text-base leading-7">{spotlight.lede}</p>
      {(()=>{const entities=(spotlight.entities??[]).flatMap((slug)=>entityBySlug(slug)??[]);
        return entities.length>0&&<p className="meta mt-3">On the Tracker: {entities.map((entity,i)=><span key={entity.slug}>{i>0?" · ":""}<Link href={`/tracker/${entity.slug}`} className="text-link">{entity.name}</Link></span>)}</p>;})()}
      <ul className="mt-6 divide-y divide-[var(--line)] border-y hairline">
        {spotlight.claims.map((claim)=><li key={claim.text} className="grid gap-2 py-4 sm:grid-cols-[7.5rem_1fr] sm:gap-5">
          <span className={`mono self-start text-[11px] uppercase tracking-wider ${claim.status==="unverified"?"text-rust":"text-muted"}`}>{STATUS_LABEL[claim.status]}</span>
          <div><p className="text-sm leading-6">{claim.text}</p>
            <p className="meta mt-1.5 flex flex-wrap gap-x-3 gap-y-1">{claim.sources.map((source)=><a key={source.url+source.name} href={source.url} target="_blank" rel="noreferrer" className="whitespace-nowrap underline underline-offset-2 hover:text-ink">{source.name}, {shortDate(source.publishedAt)}</a>)}</p></div>
        </li>)}
      </ul>
      <p className="meta mt-4">{counts.reported} reported: from the primary source or two independent publishers · {counts.unverified} unverified: resting on one demo or one person&apos;s word that no one has repeated. Checked {shortDate(spotlight.checkedAt)}. Context only: it does not change the Threat Index.</p>
    </div>
    {/* With no stored coverage the claims stand alone: an empty box would only add noise. */}
    {error?<p className="card mt-2 p-6 text-sm text-muted">Coverage could not be loaded right now.</p>
      :rows.length>0&&<>
        <div className="mt-2"><StoryGrid>{rows.map((row)=><StoryCard key={row.id} row={row} now={now} noPhotoPanel={false}/>)}</StoryGrid></div>
        <p className="meta mt-3 px-1">Coverage since {shortDate(spotlight.since)}, newest first. <Link href="/news" className="text-link">All news →</Link></p>
      </>}
  </section>;
}
