import {OUTLOOK_LABELS,VERDICT_LABELS,modelFactsStale,releasePace,type ModelFacts,type ModelSource} from "@/lib/frontier/model-facts";

const date=(iso:string)=>new Date(iso.length===10?`${iso}T00:00:00Z`:iso).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const href=(source:ModelSource)=>source.page??source.uri;

function SourceLink({source}:{source:ModelSource|undefined}){
  if(!source)return null;
  return <a href={href(source)} target="_blank" rel="noreferrer" className="text-link hover:text-ink" title={`${source.title} · retrieved ${source.retrieved_at.slice(0,10)} · SHA-256 ${source.content_hash}`}>{source.publisher}</a>;
}

/** The current model's checked figures, its release history with a pace-based estimate of the next release, what has
 *  been said about the next one, and circulating claims that were checked. Every line links to its source. */
export function ModelFactsCard({item,now}:{item:ModelFacts;now:Date}){
  const stale=modelFactsStale(item,now);
  const pace=releasePace(item,now);
  const releases=[...item.releases].sort((a,b)=>b.date.localeCompare(a.date));
  return <section aria-labelledby="model-facts" className="card grid gap-8 p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-14">
    <div>
      <p className="eyebrow kicker">Checked at the source</p>
      <h2 id="model-facts" className="h-section mt-3">{item.model} <span className="text-muted">· {item.maker}</span></h2>
      <p className="mt-3 max-w-md leading-7 text-muted">The latest release, on {date(item.released)}. Each figure and date is as its source gave it when checked.</p>
      {stale&&<p className="meta mt-4 text-ink"><span className="pill pill-sm">Stale</span> Checked {date(item.checkedAt)}; models change often, so this may be out of date.</p>}

      {pace&&<div className="mt-8 rounded-inner bg-surface p-5">
        <h3 className="eyebrow">Next release, if the pace holds</h3>
        <p className="mt-3 text-[26px] leading-tight">Around <span className="number">{date(pace.expected)}</span></p>
        <p className="meta mt-1">Range {date(pace.earliest)} to {date(pace.latest)}</p>
        {pace.overdue&&<p className="meta mt-3 text-ink"><span className="pill pill-sm">Past the range</span> No release has come in the whole range, so the pace no longer describes this line.</p>}
        {pace.due&&<p className="meta mt-3 text-ink">The middle date has passed; the range has not.</p>}
        <p className="mt-3 text-sm leading-6 text-muted">The last {pace.gaps.length} gaps between releases had a median of {pace.medianGap} days (shortest {Math.min(...pace.gaps)}, longest {Math.max(...pace.gaps)}). Added to the last release, that gives the date; the shortest and longest gaps give the range. This is a pattern, not an announcement, and nothing the maker has said goes into it.</p>
      </div>}

      <p className="meta mt-6">Checked {date(item.checkedAt)}.</p>
      <details className="meta mt-2">
        <summary className="cursor-pointer text-link hover:text-ink">All {item.sources.length} sources</summary>
        <ul className="mt-2 space-y-2">{item.sources.map((source)=><li key={source.uri}>
          <a href={href(source)} target="_blank" rel="noreferrer" className="text-link hover:text-ink">{source.title}</a> · {source.publisher} · retrieved {source.retrieved_at.slice(0,10)} · <span className="font-mono" title={source.content_hash}>sha256 {source.content_hash.slice(0,12)}…</span>
        </li>)}</ul>
      </details>
    </div>

    <div className="min-w-0 space-y-10">
      {item.facts.length>0&&<dl className="divide-y divide-[var(--line)] border-y hairline text-[15px]">{item.facts.map((fact)=><div key={fact.label} className="flex justify-between gap-6 py-3">
        <dt className="text-muted">{fact.label}</dt>
        <dd className="text-right"><span className="number">{fact.value}</span><span className="meta block">{item.sources[fact.source]?.publisher}</span></dd>
      </div>)}</dl>}

      {item.outlook.length>0&&<div>
        <h3 className="eyebrow">What&rsquo;s been said about the next one</h3>
        <ul className="mt-3 space-y-4">{item.outlook.map((said)=><li key={`${said.source}-${said.said}`}>
          <p className="text-[15px] leading-6"><span className="pill pill-sm mr-2">{OUTLOOK_LABELS[said.kind]}</span>{said.said}</p>
          <p className="meta mt-1">{said.kind==="market"?"Read":"Said"} {date(said.date)} · <SourceLink source={item.sources[said.source]}/></p>
        </li>)}</ul>
      </div>}

      {item.claims.length>0&&<div>
        <h3 className="eyebrow">Claims checked</h3>
        <ul className="mt-3 space-y-4">{item.claims.map((claim)=><li key={claim.claim}>
          <p className="text-[15px] leading-6"><span className={`pill pill-sm mr-2 ${claim.verdict==="accurate"?"text-verified":""}`}>{VERDICT_LABELS[claim.verdict]}</span>&ldquo;{claim.claim}&rdquo;</p>
          <p className="mt-1 text-sm leading-6 text-muted">{claim.finding}{claim.source!==undefined&&<> · <SourceLink source={item.sources[claim.source]}/></>}</p>
        </li>)}</ul>
      </div>}

      {releases.length>0&&<div>
        <h3 className="eyebrow">Release history</h3>
        <p className="meta mt-2">{item.releaseScope}</p>
        <ol className="mt-3 divide-y divide-[var(--line)] border-y hairline text-[15px]">{releases.map((release)=><li key={release.name} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4 py-2.5">
          <span className="number text-muted">{date(release.date)}</span>
          <span>{release.name} <span className="meta">· <SourceLink source={item.sources[release.source]}/></span>
            {release.note&&<span className="meta block">{release.note}{release.noteSources?.map((index)=><span key={index}> · <SourceLink source={item.sources[index]}/></span>)}</span>}
            {release.excludeFromPace&&<span className="meta block"><span className="pill pill-sm mr-1">Date not confirmed</span>{release.excludeFromPace}</span>}
          </span>
        </li>)}</ol>
      </div>}
    </div>
  </section>;
}
