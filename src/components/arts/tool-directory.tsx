import Image from "next/image";
import Link from "next/link";
import {EntityAvatar} from "@/components/frontier/entity-avatar";
import {ARTS_KINDS,toolsOfKind,type ArtsKind,type ArtsTool} from "@/lib/arts/tools";
import {ARTS_HERITAGE_CHECKED_AT,heritageOf} from "@/lib/arts/heritage";

const day=(iso:string)=>new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});

/** Each medium's picture gets its own frame: an arch for image, a long pill (a strip of film) for video, a disc for
 *  sound. Decoration only; the picture inside is the credited public-domain work. */
const FRAME:Record<ArtsKind,string>={
  image:"aspect-[4/5] w-32 rounded-t-full rounded-b-[18px] md:w-40",
  video:"aspect-[2/1] w-56 rounded-full md:w-72",
  music:"aspect-square w-36 rounded-full md:w-44",
};

/** One tool as a card: the maker's mark, the name, what it makes, a listing or shutdown notice, and its links. */
function ToolCard({tool}:{tool:ArtsTool}){
  return <li className="flex">
    <article className={`card flex w-full flex-col p-5 md:p-6 ${tool.discontinued?"opacity-80":""}`}>
      <div className="flex items-start justify-between gap-3">
        <EntityAvatar slug={tool.entity} name={tool.maker}/>
        {tool.discontinued?<span className="tag">Shut down</span>:tool.listing?<a href={tool.listing.source.url} target="_blank" rel="noreferrer" className="tag hover:text-ink" title={`Listing: ${tool.listing.source.name}, ${day(tool.listing.source.publishedAt)}`}>{tool.listing.exchange}: {tool.listing.ticker}</a>:null}
      </div>
      <h3 className={`display mt-5 text-[1.75rem] leading-none ${tool.discontinued?"text-muted line-through decoration-1":""}`}>{tool.name}</h3>
      <p className="mt-1.5 text-[13px] text-muted">{tool.maker}{tool.listing&&!tool.listing.company.startsWith(tool.maker)?` · part of ${tool.listing.company}`:""}</p>
      <p className="mt-4 text-[15px] leading-6 text-pretty">{tool.makes}</p>
      {tool.discontinued&&<p className="mt-3 text-[13px] leading-5 text-muted">{tool.discontinued.text} <a href={tool.discontinued.source.url} target="_blank" rel="noreferrer" className="text-link">{tool.discontinued.source.name}</a></p>}
      <div className="mt-auto pt-5"><div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t hairline pt-4 text-[13px]">
        {tool.examples?<a href={tool.examples.url} target="_blank" rel="noreferrer" className="text-link">{tool.examples.label}</a>
          :<span className="text-muted">No examples: closed</span>}
        <Link href={`/tracker/${tool.entity}`} className="group inline-flex items-center gap-1.5 text-muted hover:text-ink">Tracker <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span></Link>
      </div></div>
    </article>
  </li>;
}

/** A medium's picture: the public-domain work in the medium's frame, with its credit and a link to its Commons page. */
function Heritage({kind}:{kind:ArtsKind}){
  const work=heritageOf(kind);
  if(!work)return null;
  return <figure className="flex shrink-0 flex-col items-start md:items-end">
    <div className={`relative overflow-hidden bg-raised shadow-[0_24px_48px_-30px_rgba(0,0,0,.5)] ${FRAME[kind]}`}>
      <Image src={work.image} alt={`${work.title}, ${work.maker}, ${work.date}`} fill sizes="18rem" className="object-cover" style={{objectPosition:work.focus}}/>
    </div>
    <figcaption className="meta mt-2.5 max-w-[18rem] text-[11px] leading-4 md:text-right">{work.maker}, <i>{work.title}</i>, {work.date}. {work.licence}; {work.via}, via <a href={work.page} target="_blank" rel="noreferrer" className="text-link">Wikimedia Commons</a>.</figcaption>
  </figure>;
}

/** The tools by medium: a jump bar, then a section per medium, each opening with a card that names the medium beside
 *  a public-domain work from before generative AI, followed by one card per tool linking to its maker's own examples. */
export function ToolDirectory(){
  return <div>
    <nav aria-label="Jump to a medium" className="flex flex-wrap gap-1.5 px-1">
      {ARTS_KINDS.map((kind)=><a key={kind.key} href={`#arts-${kind.key}`} className="pill pill-sm text-muted hover:text-ink">{kind.title} <span className="mono ml-1 text-[11px] opacity-70">{toolsOfKind(kind.key).length}</span></a>)}
    </nav>
    {ARTS_KINDS.map((kind,index)=>{
      const tools=toolsOfKind(kind.key);
      return <section key={kind.key} aria-labelledby={`arts-${kind.key}`} className="pt-10">
        <div className="glow-panel glow-violet flex flex-col gap-6 rounded-[20px] px-6 py-7 md:flex-row md:items-center md:justify-between md:px-10 md:py-8">
          <div className="min-w-0">
            <p className="mono text-[11px] tracking-[.1em] text-inverse-muted uppercase">{String(index+1).padStart(2,"0")} · {tools.length} tools</p>
            <h2 id={`arts-${kind.key}`} className="display mt-2 scroll-mt-24 text-[clamp(2.6rem,6vw,4.5rem)] leading-[.92] text-white">{kind.title}</h2>
            <p className="mt-3 max-w-sm text-[clamp(1.05rem,1.5vw,1.25rem)] leading-snug font-light text-white/80">{kind.summary}</p>
          </div>
          <Heritage kind={kind.key}/>
        </div>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{tools.map((tool)=><ToolCard key={tool.key} tool={tool}/>)}</ul>
      </section>;
    })}
    <p className="meta mt-10 px-1">Each medium&apos;s picture is a public-domain work made long before generative AI, credited where it appears; the Commons pages were checked {day(ARTS_HERITAGE_CHECKED_AT)}. Nothing made with these tools is copied onto this site: to see what a tool makes, follow its public examples.</p>
  </div>;
}
