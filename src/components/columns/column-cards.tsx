import {feedAge} from "@/lib/future-feed/format";
import {columnWriter,STANCE_LABELS} from "@/lib/columns/writers";
import type {StoredColumn} from "@/lib/data/repositories/columns";

const initials=(name:string)=>name.split(/\s+and\s+|\s+/).filter((part)=>/^[A-Z]/.test(part)).slice(0,2).map((part)=>part[0]).join("");

/** Text-led column cards: writer, headline, a short excerpt and a link to the writer's own site. */
export function ColumnCards({items,asOfMs}:{items:readonly StoredColumn[];asOfMs:number}){
  return <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">{items.map((item)=>{
    const writer=columnWriter(item.writer);
    if(!writer)return null;
    return <li key={item.id} data-column-id={item.id} className="card flex flex-col p-5 md:p-6">
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--chip)] text-[13px] font-medium tracking-[.02em]">{initials(writer.name)}</span>
        <div className="min-w-0 text-[13px] leading-5">
          <p className="truncate">{writer.name}</p>
          <p className="truncate text-muted">{writer.publication}</p>
        </div>
      </div>
      <a href={item.url} target="_blank" rel="noopener" className="mt-4 text-[18px] leading-snug tracking-[-.01em] hover:underline">{item.title}</a>
      {item.excerpt&&<p className="mt-2 text-[15px] leading-7 text-muted">{item.excerpt}</p>}
      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
          <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-[10.5px] uppercase tracking-[.08em]">Opinion</span>
          <span>{STANCE_LABELS[writer.stance]}</span>
          <time dateTime={item.publishedAt} title={new Date(item.publishedAt).toUTCString()}>{feedAge(item.publishedAt,asOfMs)}</time>
        </div>
        <a href={item.url} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1.5 border-t border-[var(--line)] pt-3 text-[13px] text-muted hover:text-ink w-full">Read at {writer.publication} <span aria-hidden>↗</span></a>
      </div>
    </li>;
  })}</ul>;
}
