import images from "@/lib/frontier/entity-images.json";

type ImageEntry=(typeof images.images)[keyof typeof images.images];
const IMAGES=images.images as Record<string,ImageEntry|undefined>;

export function entityImage(slug:string):ImageEntry|undefined{ return IMAGES[slug]; }

const SIZES={sm:{box:24,tile:"h-6",wide:"w-9",logo:"max-h-4",text:"text-[10px]"},md:{box:40,tile:"h-10",wide:"w-16",logo:"max-h-7",text:"text-[13px]"},lg:{box:80,tile:"h-20",wide:"w-32",logo:"max-h-14",text:"text-[24px]"}} as const;

/** A portrait (round) or logo (white tile) from Wikimedia Commons, or a monogram when there is none. */
export function EntityAvatar({slug,name,size="md"}:{slug:string;name:string;size?:keyof typeof SIZES}){
  const image=IMAGES[slug];
  const dims=SIZES[size];
  const box={width:dims.box,height:dims.box};
  const credit=image?`${image.kind==="logo"?"Logo":"Photo"}: ${image.artist}, ${image.license}, via Wikimedia Commons`:undefined;
  // Plain <img>: the files are pre-sized 160 px thumbnails, so the image optimizer would add cost and nothing else.
  // eslint-disable-next-line @next/next/no-img-element
  if(image?.kind==="portrait")return <img src={image.src} alt="" title={credit} width={dims.box} height={dims.box} loading="lazy" style={box} className="shrink-0 rounded-full bg-raised object-cover object-top"/>;
  if(image?.kind==="logo"){
    const wide=image.width/image.height>1.6;
    // eslint-disable-next-line @next/next/no-img-element -- see above
    return <span title={credit} style={wide?undefined:{width:dims.box}} className={`flex ${dims.tile} shrink-0 items-center justify-center rounded-xl bg-white px-1.5 ${wide?dims.wide:""} ${size==="lg"?"rounded-2xl px-3":""}`}><img src={image.src} alt="" width={image.width} height={image.height} loading="lazy" className={`${dims.logo} w-full object-contain`}/></span>;
  }
  const letters=name.replace(/\band\b.*$/,"").split(/\s+/).filter(Boolean).slice(0,2).map((word)=>word[0]).join("").toUpperCase();
  return <span aria-hidden style={box} className={`flex shrink-0 items-center justify-center rounded-full bg-raised ${dims.text} font-medium text-muted`}>{letters}</span>;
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
