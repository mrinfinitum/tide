import Image from "next/image";
import {CardMotion} from "@/components/ui/card-shuffle";
import type {StoredFeedItem} from "@/lib/data/repositories/future-feed";
import {feedAge} from "@/lib/future-feed/format";
import {displayableFeedImage} from "@/lib/future-feed/image-hosts";
import {instagramEmbedUrl,SOURCE_LABELS} from "@/lib/future-feed/sources";
import {InstagramEmbed} from "./instagram-embed";

function Credit({item,asOfMs}:{item:StoredFeedItem;asOfMs:number}){
  return <p className="meta mt-2 line-clamp-2 min-h-10 leading-5">
    {item.author&&<>{item.authorUrl?<a href={item.authorUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{item.author}</a>:item.author}{" · "}</>}
    {SOURCE_LABELS[item.source]}
    {item.source==="mastodon"||item.source==="instagram"?<> · #{item.tag}</>:null}
    {item.license&&<> · {item.license}</>}
    {" · "}<time dateTime={item.publishedAt}>{feedAge(item.publishedAt,asOfMs)}</time>
  </p>;
}

/** A grid of feed items, all one size: each picture is cropped to fill the same 4:3 frame (never stretched) and the
 *  text below is held to fixed lines. Every picture links to its source and carries its author, source, license and date. */
export function FeedGrid({items,asOfMs,eagerCount=0}:{items:readonly StoredFeedItem[];asOfMs:number;eagerCount?:number}){
  return <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {items.map((item,index)=>{
      const image=displayableFeedImage(item.imageUrl);
      const embed=item.source==="instagram"?instagramEmbedUrl(item.url):null;
      if(!image&&!embed)return null;
      return <CardMotion key={item.id} id={`feed-${item.id}`}><li data-feed-id={item.id}>
        <article className="card flex h-full flex-col overflow-hidden !p-0">
          {image?<a href={item.url} target="_blank" rel="noopener noreferrer" className="no-ext group relative block aspect-[4/3] overflow-hidden bg-raised">
            <Image src={image} alt={item.imageAlt??item.title} fill sizes="(min-width:1280px) 22vw,(min-width:1024px) 30vw,(min-width:640px) 46vw,92vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.02]" loading={index<eagerCount?"eager":"lazy"}/>
            <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] text-white backdrop-blur">{item.topic}</span>
          </a>:<InstagramEmbed embedUrl={embed as string} permalink={item.url} title={item.title}/>}
          <div className="px-4 pb-4 pt-3">
            <h2 className="line-clamp-2 min-h-12 text-[15px] leading-6 tracking-[-.01em]"><a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{item.title}</a></h2>
            {/* Instagram posts have no picture to caption, so their description (for hand-added posts, why it is here and
                what is unverified) is shown instead. */}
            {embed&&item.text&&<p className="mt-1.5 line-clamp-3 text-[13px] leading-5 text-muted">{item.text}</p>}
            <Credit item={item} asOfMs={asOfMs}/>
          </div>
        </article>
      </li></CardMotion>;
    })}
  </ul>;
}

/** One line on where the feed comes from and how fresh it is, marked when stale. */
export function FeedStatus({lastRunAt,stale,asOfMs}:{lastRunAt:string|null;stale:boolean;asOfMs:number}){
  return <span className={`meta block ${stale?"!text-rust":""}`}>
    {stale?"Stale: ":""}{lastRunAt?`Last pulled ${feedAge(lastRunAt,asOfMs)}`:"Not pulled yet"} · NASA, Wikimedia Commons and Mastodon hashtags, refreshed while people visit
  </span>;
}
