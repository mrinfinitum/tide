import images from "@/lib/frontier/entity-images.json";

type ImageEntry=(typeof images.images)[keyof typeof images.images];
const IMAGES=images.images as Record<string,ImageEntry|undefined>;

export function entityImage(slug:string):ImageEntry|undefined{ return IMAGES[slug]; }

/** A portrait (round) or logo (white tile) from Wikimedia Commons, or a monogram when there is none. */
export function EntityAvatar({slug,name}:{slug:string;name:string}){
  const image=IMAGES[slug];
  const credit=image?`${image.kind==="logo"?"Logo":"Photo"}: ${image.artist}, ${image.license}, via Wikimedia Commons`:undefined;
  // Plain <img>: the files are pre-sized 160 px thumbnails, so the image optimizer would add cost and nothing else.
  // eslint-disable-next-line @next/next/no-img-element
  if(image?.kind==="portrait")return <img src={image.src} alt="" title={credit} width={40} height={40} loading="lazy" className="size-10 shrink-0 rounded-full bg-raised object-cover object-top"/>;
  if(image?.kind==="logo"){
    const wide=image.width/image.height>1.6;
    // eslint-disable-next-line @next/next/no-img-element -- see above
    return <span title={credit} className={`flex h-10 shrink-0 items-center justify-center rounded-xl bg-white px-1.5 ${wide?"w-16":"w-10"}`}><img src={image.src} alt="" width={image.width} height={image.height} loading="lazy" className="max-h-7 w-full object-contain"/></span>;
  }
  const letters=name.replace(/\band\b.*$/,"").split(/\s+/).filter(Boolean).slice(0,2).map((word)=>word[0]).join("").toUpperCase();
  return <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-raised text-[13px] font-medium text-muted">{letters}</span>;
}

/** Attribution for every image shown, as their licences require. */
export function EntityImageCredits({slugs}:{slugs:readonly string[]}){
  const shown=slugs.map((slug)=>[slug,IMAGES[slug]] as const).filter((pair):pair is readonly [string,ImageEntry]=>Boolean(pair[1]));
  if(!shown.length)return null;
  return <details className="group mt-12 card p-5 md:p-6">
    <summary className="meta cursor-pointer list-none hover:text-ink"><span aria-hidden className="mr-2 inline-block transition-transform group-open:rotate-90">›</span>Image credits: photos and logos from Wikimedia Commons</summary>
    <p className="meta mt-3">Photos are used under the licences listed. Logos are trademarks of their owners, shown only to identify them; their use implies no endorsement. Each image was retrieved on the date shown.</p>
    <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-[13px] text-muted sm:grid-cols-2">{shown.map(([slug,image])=><li key={slug}>
      <a className="text-link hover:text-ink" href={image.sourcePage} target="_blank" rel="noreferrer">{image.file}</a> · {image.artist} · {image.licenseUrl?<a className="text-link hover:text-ink" href={image.licenseUrl} target="_blank" rel="noreferrer">{image.license}</a>:image.license} · retrieved {image.retrievedAt.slice(0,10)}
    </li>)}</ul>
  </details>;
}
