import {newsImageAt,newsImageSrcSet} from "@/lib/news/image-hosts";

/** A news picture from this site's image route, filling its positioned parent like next/image's `fill`. It lists every
 *  width the route resizes to, so a 300-pixel card slot downloads a 480-pixel WebP rather than the publisher's original.
 *  A plain img rather than next/image: the site's image optimizer is switched off (next.config.ts), which would send the
 *  full-size original to every slot. `src` is an address from displayableNewsImage. */
export function NewsImage({src,sizes,eager=false,draggable,className=""}:{src:string;sizes:string;eager?:boolean;draggable?:boolean;className?:string}){
  // eslint-disable-next-line @next/next/no-img-element -- next/image cannot resize here; see above
  return <img src={newsImageAt(src,960)} srcSet={newsImageSrcSet(src)} sizes={sizes} alt="" draggable={draggable}
    loading={eager?"eager":"lazy"} fetchPriority={eager?"high":undefined} decoding="async"
    className={`absolute inset-0 h-full w-full ${className}`}/>;
}
