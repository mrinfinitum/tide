import {feedAge} from "@/lib/future-feed/format";
import {ShareButton} from "@/components/ui/share-button";
import {columnWriter,STANCE_LABELS} from "@/lib/columns/writers";
import Link from "next/link";
import {CardMotion} from "@/components/ui/card-shuffle";
import type {ArticleEntry} from "@/lib/columns/article-list";
import {essayDate} from "@/lib/columns/featured-essays";
import {writerFaces} from "@/lib/columns/photos";
import type {ColumnWriter} from "@/lib/columns/writers";

/** The writer's face: a Commons portrait where one exists (credited on the page), otherwise an initial. Two authors
 *  overlap. The photo carries its author and license in its tooltip. */
export function WriterAvatars({writer,size="h-10 w-10"}:{writer:ColumnWriter;size?:string}){
  return <span aria-hidden className="flex shrink-0 -space-x-2.5">{writerFaces(writer).map((face)=>face.photo
    // eslint-disable-next-line @next/next/no-img-element -- self-hosted 200px portraits; next/image adds nothing here
    ?<img key={face.name} src={face.photo.src} alt="" width={face.photo.width} height={face.photo.height} loading="lazy" title={`${face.name}. Photo: ${face.photo.artist}, ${face.photo.license}, via Wikimedia Commons`} className={`${size} rounded-full object-cover ring-2 ring-[var(--surface)]`} style={{objectPosition:face.focus}}/>
    :<span key={face.name} title={face.name} className={`${size} grid place-items-center rounded-full bg-[var(--chip)] text-[13px] font-medium ring-2 ring-[var(--surface)]`}>{face.initial}</span>)}</span>;
}

/** Initials for an author the site does not follow, so every card has a face or a letter. */
const Initial=({name}:{name:string})=><span aria-hidden title={name} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--chip)] text-[13px] font-medium">{name.trim().charAt(0).toUpperCase()}</span>;

/** The Articles list: one card per column or essay, newest first, each linking out to the writer's own site.
 *  Choosing a filter shuffles the cards (CardMotion). */
export function ArticleCards({items,asOfMs}:{items:readonly ArticleEntry[];asOfMs:number}){
  // One height for every card in the grid; headline and text are held to a few lines.
  return <ul className="grid gap-2 md:auto-rows-fr md:grid-cols-2 xl:grid-cols-3">{items.map((item)=>{
    const writer=item.writer?columnWriter(item.writer):undefined;
    const essay=item.kind==="essay";
    return <CardMotion key={item.id} id={`article-${item.id}`}><li data-article-id={item.id} className="card flex flex-col p-5 md:p-6">
      <div className="flex items-center gap-3">
        {writer?<WriterAvatars writer={writer}/>:<Initial name={item.author}/>}
        <div className="min-w-0 text-[13px] leading-5">
          <p className="truncate">{item.entity?<Link href={`/tracker/${item.entity}`} className="hover:underline">{item.author}</Link>:item.author}</p>
          <p className="truncate text-muted">{item.publication}</p>
        </div>
      </div>
      <a href={item.url} target="_blank" rel="noopener" className="mt-4 line-clamp-3 text-[18px] leading-snug tracking-[-.01em] hover:underline">{item.title}</a>
      {item.text&&<p className="mt-2 line-clamp-4 text-[15px] leading-7 text-muted">{item.text}</p>}
      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
          <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-[11px] uppercase tracking-[.08em]">{essay?"Essay":"Opinion"}</span>
          {writer&&<span>{STANCE_LABELS[writer.stance]}</span>}
          {essay
            ?<time dateTime={item.published} title={`Retrieved ${item.retrievedAt.slice(0,10)} · SHA-256 ${item.contentHash??""}`}>{essayDate(item.published)}</time>
            :<time dateTime={item.published} title={new Date(item.published).toUTCString()}>{feedAge(item.published,asOfMs)}</time>}
          {essay&&<span title="The summary is Frontier Drift's own account of the argument, checked against the page; it is not a quotation.">Summary ours</span>}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-2">
          <a href={item.url} target="_blank" rel="noopener" className="text-[13px] text-muted hover:text-ink">Read at {item.publication}</a>
          {/* An article has no page of ours, so a share points at the writer's own post. */}
          <ShareButton url={item.url} title={`${item.title} (${item.author})`}/>
        </div>
      </div>
    </li></CardMotion>;
  })}</ul>;
}
