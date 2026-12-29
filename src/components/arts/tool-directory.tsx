import Image from "next/image";
import Link from "next/link";
import {EntityAvatar} from "@/components/frontier/entity-avatar";
import {ARTS_KINDS,toolsOfKind,type ArtsKind,type ArtsTool} from "@/lib/arts/tools";
import {ARTS_HERITAGE_CHECKED_AT,heritageOf} from "@/lib/arts/heritage";

const day=(iso:string)=>new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});

/** Each medium's picture gets its own frame: an arch for image, a long pill (a strip of film) for video, a disc for
 *  sound. Decoration only; the picture inside is the credited public-domain work. */
const FRAME:Record<ArtsKind,string>={
  image:"aspect-[4/5] max-w-[26rem] rounded-t-full rounded-b-[24px]",
  video:"aspect-[2/1] rounded-full",
  music:"aspect-square max-w-[24rem] rounded-full",
};

/** One tool as a row: the maker's mark, the name, what it makes, a listing or shutdown notice, and its links. */
function ToolRow({tool}:{tool:ArtsTool}){
  return <li className="grid grid-cols-[4rem_minmax(0,1fr)] gap-x-4 gap-y-3 border-t hairline py-6 last:border-b sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:gap-x-5">
    <span className="pt-0.5"><EntityAvatar slug={tool.entity} name={tool.maker}/></span>
    <div className="min-w-0">
      <h3 className={`display text-[clamp(1.6rem,2.4vw,2.1rem)] leading-none ${tool.discontinued?"text-muted line-through decoration-1":""}`}>{tool.name}</h3>
      <p className="mt-1.5 text-[13px] text-muted">{tool.maker}{tool.discontinued?" · shut down":""}</p>
      <p className="mt-3 max-w-md text-[15px] leading-6 text-pretty">{tool.makes}</p>
      {tool.listing&&<a href={tool.listing.source.url} target="_blank" rel="noreferrer" className="tag mt-3 hover:text-ink" title={`${tool.listing.source.name}, ${day(tool.listing.source.publishedAt)}`}>Listed · {tool.listing.company} {tool.listing.exchange}: {tool.listing.ticker}</a>}
      {tool.discontinued&&<p className="mt-3 max-w-md text-[13px] leading-5 text-muted">{tool.discontinued.text} <a href={tool.discontinued.source.url} target="_blank" rel="noreferrer" className="text-link">{tool.discontinued.source.name}</a></p>}
    </div>
    <div className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] sm:col-start-3 sm:flex-col sm:items-end sm:gap-y-1.5 sm:text-right">
      {tool.examples?<a href={tool.examples.url} target="_blank" rel="noreferrer" className="text-link whitespace-nowrap">{tool.examples.label}</a>
        :<span className="text-muted whitespace-nowrap">No examples: closed</span>}
      <Link href={`/tracker/${tool.entity}`} className="group inline-flex items-center gap-1.5 whitespace-nowrap text-muted hover:text-ink">Tracker <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span></Link>
    </div>
  </li>;
}

/** A medium's picture: the public-domain work in the medium's frame, with its credit and a link to its Commons page. */
function Heritage({kind}:{kind:ArtsKind}){
  const work=heritageOf(kind);
  if(!work)return null;
  return <figure className="mt-8">
    <div className={`relative w-full overflow-hidden bg-raised shadow-[0_30px_60px_-34px_rgba(0,0,0,.45)] ${FRAME[kind]}`}>
      <Image src={work.image} alt={`${work.title}, ${work.maker}, ${work.date}`} fill sizes="(min-width: 1024px) 34vw, 90vw" className="object-cover" style={{objectPosition:work.focus}}/>
    </div>
    <figcaption className="meta mt-3 max-w-[26rem] text-[12px] leading-5">{work.maker}, <i>{work.title}</i>, {work.date}. {work.licence}; {work.via}, via <a href={work.page} target="_blank" rel="noreferrer" className="text-link">Wikimedia Commons</a>.</figcaption>
  </figure>;
}

/** The tools by medium, one spread each: the medium named large with a public-domain work from before generative AI,
 *  and beside it the medium's tools as rows, each linking to its maker's own public examples. Spreads alternate sides. */
export function ToolDirectory(){
  return <div>{ARTS_KINDS.map((kind,index)=>{
    const tools=toolsOfKind(kind.key);
    const flip=index%2===1;
    return <section key={kind.key} aria-labelledby={`arts-${kind.key}`} className="grid gap-10 border-t hairline py-14 first:border-t-0 md:py-20 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:gap-16">
      <div className={`min-w-0 ${flip?"lg:order-2":""}`}>
        <p className="mono text-[11px] tracking-[.1em] text-muted uppercase">{String(index+1).padStart(2,"0")} · {tools.length} tools</p>
        <h2 id={`arts-${kind.key}`} className="display mt-3 scroll-mt-24 text-[clamp(3rem,7vw,6rem)] leading-[.92]">{kind.title}</h2>
        <p className="mt-3 max-w-sm text-[clamp(1.1rem,1.6vw,1.35rem)] leading-snug font-light text-[var(--arts-ink)]">{kind.summary}</p>
        <Heritage kind={kind.key}/>
      </div>
      <ul className={`min-w-0 self-end ${flip?"lg:order-1":""}`}>{tools.map((tool)=><ToolRow key={tool.key} tool={tool}/>)}</ul>
    </section>;
  })}
    <p className="meta border-t hairline px-1 pt-6">Each medium&apos;s picture is a public-domain work made long before generative AI, credited where it appears; the Commons pages were checked {day(ARTS_HERITAGE_CHECKED_AT)}. Nothing made with these tools is copied onto this site: to see what a tool makes, follow its public examples.</p>
  </div>;
}
