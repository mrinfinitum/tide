import Link from "next/link";
import {EntityAvatar} from "@/components/frontier/entity-avatar";
import {ARTS_KINDS,toolsOfKind,type ArtsTool} from "@/lib/arts/tools";
import {CoverArt,ToolCover} from "./tool-cover";

const day=(iso:string)=>new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});

function ToolCard({tool}:{tool:ArtsTool}){
  return <li className="card flex flex-col overflow-hidden">
    <ToolCover tool={tool}/>
    <div className="flex flex-1 flex-col p-6">
    <div className="flex items-center gap-3">
      <EntityAvatar slug={tool.entity} name={tool.maker}/>
      <div className="min-w-0">
        <h3 className="truncate text-lg leading-6 tracking-[-.02em]">{tool.name}</h3>
        <p className="truncate text-[13px] text-muted">{tool.maker}</p>
      </div>
    </div>
    <p className="mt-4 text-[15px] leading-6 text-pretty">{tool.makes}</p>
    {(tool.discontinued||tool.listing)&&<div className="mt-4 flex flex-wrap gap-2">
      {tool.discontinued&&<span className="tag !text-rust">Discontinued</span>}
      {tool.listing?<a href={tool.listing.source.url} target="_blank" rel="noreferrer" className="tag hover:text-ink" title={`${tool.listing.source.name}, ${day(tool.listing.source.publishedAt)}`}>
        Listed · {tool.listing.company} {tool.listing.exchange}: {tool.listing.ticker}</a>:null}
    </div>}
    {tool.discontinued&&<p className="mt-3 text-[13px] leading-5 text-muted">{tool.discontinued.text} <a href={tool.discontinued.source.url} target="_blank" rel="noreferrer" className="text-link">{tool.discontinued.source.name}</a></p>}
    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-5 text-[13px]">
      {tool.examples?<a href={tool.examples.url} target="_blank" rel="noreferrer" className="text-link">Public examples: {tool.examples.label}</a>
        :<span className="text-muted">No public examples: closed</span>}
      <Link href={`/tracker/${tool.entity}`} className="group inline-flex items-center gap-2 text-muted hover:text-ink">Tracker <span aria-hidden className="mono transition-transform group-hover:translate-x-1">⟶</span></Link>
    </div>
    </div>
  </li>;
}

/** The tools grouped as image, video, and music and voice, each linking to its maker's own public examples. Each card's
 *  cover is a pattern this site draws (see ToolCover), never something made with the tool. */
export function ToolDirectory(){
  return <div className="grid gap-10">{ARTS_KINDS.map((kind,index)=><section key={kind.key} aria-labelledby={`arts-${kind.key}`}>
    {/* The medium's banner: its own pattern, wide, with the name set large over it. */}
    <div className="relative mb-2 overflow-hidden rounded-panel bg-[#0e0c16] text-white">
      <div aria-hidden className="absolute inset-0"><CoverArt seed={`medium-${kind.key}`} kind={kind.key} panels={4}/></div>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/25 to-transparent"/>
      <div className="relative flex min-h-[11rem] flex-col justify-end gap-2 p-6 md:min-h-[14rem] md:p-8">
        <p className="mono text-[11px] tracking-[.12em] text-white/70 uppercase">{String(index+1).padStart(2,"0")} · {toolsOfKind(kind.key).length} tools</p>
        <h3 id={`arts-${kind.key}`} className="display scroll-mt-24 text-[clamp(2.2rem,5vw,3.6rem)] leading-[1]">{kind.title}</h3>
        <p className="max-w-md text-[15px] leading-6 text-white/80">{kind.summary}</p>
      </div>
    </div>
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{toolsOfKind(kind.key).map((tool)=><ToolCard key={tool.key} tool={tool}/>)}</ul>
  </section>)}
    <p className="meta px-1">Banners and card covers are abstract patterns this site draws from each name, in the style of its medium. None is made with the tool; to see what a tool makes, follow its public examples.</p>
  </div>;
}
