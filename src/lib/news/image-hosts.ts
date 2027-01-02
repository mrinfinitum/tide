// Publisher image servers whose feed images the news pages may show. Each picture is fetched by this site's own
// image route (/api/news-image, which refuses any host or path not listed here) and resized by its image optimizer
// (/_next/image), so visitors' browsers never contact the publishers. The page checks each image against this list,
// and a story whose image is from anywhere else is shown without one. (The list outgrew Next.js's limit of 50
// remotePatterns, so the check lives in the route instead of next.config.ts.)
export const NEWS_IMAGE_HOSTS:readonly {hostname:string;pathname:string;publisher:string}[]=[
  {hostname:"cdn.arstechnica.net",pathname:"/wp-content/**",publisher:"Ars Technica"},
  {hostname:"platform.theverge.com",pathname:"/wp-content/**",publisher:"The Verge"},
  {hostname:"media.wired.com",pathname:"/photos/**",publisher:"Wired"},
  {hostname:"wp.technologyreview.com",pathname:"/wp-content/**",publisher:"MIT Technology Review"},
  {hostname:"i.guim.co.uk",pathname:"/img/**",publisher:"The Guardian"},
  {hostname:"storage.ghost.io",pathname:"/c/**",publisher:"404 Media"},
  {hostname:"ichef.bbci.co.uk",pathname:"/ace/**",publisher:"BBC"},
  {hostname:"npr.brightspotcdn.com",pathname:"/dims3/**",publisher:"NPR"},
  {hostname:"img.semafor.com",pathname:"/**",publisher:"Semafor"},
  {hostname:"images.axios.com",pathname:"/**",publisher:"Axios"},
  {hostname:"image.theregister.com",pathname:"/**",publisher:"The Register"},
  {hostname:"the-decoder.com",pathname:"/wp-content/**",publisher:"The Decoder"},
  {hostname:"images.siliconangle.com",pathname:"/blogs.dir/**",publisher:"SiliconANGLE"},
  {hostname:"spectrum.ieee.org",pathname:"/media-library/**",publisher:"IEEE Spectrum"},
  {hostname:"www.zdnet.com",pathname:"/wp-content/**",publisher:"ZDNET"},
  {hostname:"fastly.restofworld.org",pathname:"/uploads/**",publisher:"Rest of World"},
  {hostname:"futurism.com",pathname:"/wp-content/**",publisher:"Futurism"},
  {hostname:"images.fastcompany.com",pathname:"/image/**",publisher:"Fast Company"},
  {hostname:"www.engadget.com",pathname:"/img/**",publisher:"Engadget"},
  {hostname:"www.cnet.com",pathname:"/wp-content/**",publisher:"CNET"},
  {hostname:"www.newscientist.com",pathname:"/wp-content/**",publisher:"New Scientist"},
  {hostname:"storage.googleapis.com",pathname:"/gweb-uniblog-publish-prod/**",publisher:"Google"},
  {hostname:"blogs.nvidia.com",pathname:"/wp-content/**",publisher:"NVIDIA"},
  {hostname:"www.pymnts.com",pathname:"/wp-content/uploads/**",publisher:"PYMNTS"},
  {hostname:"akm-img-a-in.tosshub.com",pathname:"/indiatoday/**",publisher:"India Today"},
  {hostname:"th-i.thgim.com",pathname:"/public/**",publisher:"The Hindu"},
  {hostname:"s.abcnews.com",pathname:"/images/**",publisher:"ABC News"},
  {hostname:"i0.wp.com",pathname:"/cdn.dtmg.xyz/**",publisher:"Digital Trends"},
  {hostname:"media.thenextweb.com",pathname:"/**",publisher:"The Next Web"},
  // Pictures read from the article page's own og:image (src/lib/news/article-image.ts), for feeds that send none.
  {hostname:"techcrunch.com",pathname:"/wp-content/uploads/**",publisher:"TechCrunch"},
  {hostname:"images.ctfassets.net",pathname:"/kftzwdyauwt9/**",publisher:"OpenAI"},
  // Feeds added 2026-12-27 (src/lib/threat/sources.ts), each publisher's own image server and path.
  {hostname:"i.insider.com",pathname:"/**",publisher:"Business Insider"},
  {hostname:"helios-i.mashable.com",pathname:"/imagery/**",publisher:"Mashable"},
  {hostname:"img.etimg.com",pathname:"/photo/**",publisher:"The Economic Times"},
  {hostname:"www.livemint.com",pathname:"/lm-img/**",publisher:"Mint"},
  {hostname:"cdn.i-scmp.com",pathname:"/sites/**",publisher:"South China Morning Post"},
  {hostname:"cdn.mos.cms.futurecdn.net",pathname:"/**",publisher:"TechRadar and Tom's Hardware"},
  {hostname:"image.cnbcfm.com",pathname:"/api/v1/image/**",publisher:"CNBC"},
  {hostname:"cdn.benzinga.com",pathname:"/files/**",publisher:"Benzinga"},
  {hostname:"cdn.decrypt.co",pathname:"/wp-content/**",publisher:"Decrypt"},
  {hostname:"cdn.sanity.io",pathname:"/images/6oftkxoa/**",publisher:"The Defiant"},
  // Stored this week but refused (checked 2026-12-28): each publisher's own image server and path.
  {hostname:"www.theglobeandmail.com",pathname:"/resizer/**",publisher:"The Globe and Mail"},
  {hostname:"cdn.theatlantic.com",pathname:"/thumbor/**",publisher:"The Atlantic"},
  {hostname:"static01.nyt.com",pathname:"/images/**",publisher:"The New York Times"},
  {hostname:"variety.com",pathname:"/wp-content/**",publisher:"Variety"},
  {hostname:"thehill.com",pathname:"/wp-content/**",publisher:"The Hill"},
  {hostname:"fortune.com",pathname:"/img-assets/**",publisher:"Fortune"},
  {hostname:"ca-times.brightspotcdn.com",pathname:"/dims4/**",publisher:"Los Angeles Times"},
  {hostname:"static.politico.com",pathname:"/**",publisher:"Politico"},
  {hostname:"img.etimg.com",pathname:"/thumb/**",publisher:"The Economic Times"},
  // Security publishers added 2026-12-28 (src/lib/threat/sources.ts): from their feeds or their article pages.
  {hostname:"blogger.googleusercontent.com",pathname:"/img/**",publisher:"The Hacker News"},
  {hostname:"eu-images.contentstack.com",pathname:"/v3/**",publisher:"Dark Reading"},
  {hostname:"www.csoonline.com",pathname:"/wp-content/**",publisher:"CSO Online"},
  {hostname:"www.bleepstatic.com",pathname:"/content/**",publisher:"BleepingComputer"},
  {hostname:"cms.therecord.media",pathname:"/uploads/**",publisher:"The Record"},
  {hostname:"www.securityweek.com",pathname:"/wp-content/**",publisher:"SecurityWeek"},
  {hostname:"cyberscoop.com",pathname:"/wp-content/**",publisher:"CyberScoop"},
  {hostname:"img.helpnetsecurity.com",pathname:"/wp-content/**",publisher:"Help Net Security"},
  {hostname:"assets.infosecurity-magazine.com",pathname:"/webpage/**",publisher:"Infosecurity Magazine"},
  {hostname:"cdn.nextgov.com",pathname:"/media/**",publisher:"Nextgov/FCW"},
  {hostname:"fedscoop.com",pathname:"/wp-content/**",publisher:"FedScoop"},
  {hostname:"www.eff.org",pathname:"/files/**",publisher:"EFF"},
  // Industry Dive's image service (HR Dive, CIO Dive): the path is a signed hash, so no folder narrows it.
  {hostname:"imgproxy.divecdn.com",pathname:"/**",publisher:"Industry Dive"},
  {hostname:"www.hollywoodreporter.com",pathname:"/wp-content/**",publisher:"The Hollywood Reporter"},
  {hostname:"deadline.com",pathname:"/wp-content/**",publisher:"Deadline"},
  // The Art Newspaper's images on Sanity, limited to its own project.
  {hostname:"cdn.sanity.io",pathname:"/images/cxgd3urn/**",publisher:"The Art Newspaper"},
  {hostname:"www.musicbusinessworldwide.com",pathname:"/files/**",publisher:"Music Business Worldwide"},
  {hostname:"www.publishersweekly.com",pathname:"/images/**",publisher:"Publishers Weekly"},
];

function matches(pattern:string,path:string){
  const prefix=pattern.replace(/\/\*\*$/,"/");
  return path.startsWith(prefix);
}

/** The first-party path that serves news pictures (src/app/api/news-image/route.ts). */
export const NEWS_IMAGE_ROUTE="/api/news-image";

/** The publisher's URL when it is on the list (https, default port, a listed host and path), otherwise null. */
export function allowedNewsImage(url:string|null|undefined):string|null{
  if(!url)return null;
  try{
    const parsed=new URL(url);
    if(parsed.protocol!=="https:"||parsed.port||parsed.username||parsed.password)return null;
    return NEWS_IMAGE_HOSTS.some((host)=>host.hostname===parsed.hostname&&matches(host.pathname,parsed.pathname))?parsed.href:null;
  }catch{return null;}
}

/** The widths the image route resizes to. Only these are served resized, so the CDN keeps a handful of copies per
 *  picture instead of one per requested width. */
export const NEWS_IMAGE_WIDTHS=[320,480,640,960,1280,1920] as const;

/** The requested width when it is one of NEWS_IMAGE_WIDTHS, else null (the route then sends the picture as stored). */
export function newsImageWidth(value:string|null):number|null{
  const width=Number(value);
  return (NEWS_IMAGE_WIDTHS as readonly number[]).includes(width)?width:null;
}

/** The route's address for one width of a picture from displayableNewsImage. */
export const newsImageAt=(display:string,width:number)=>`${display}&w=${width}`;

/** A srcset listing every width, so the browser fetches the smallest copy that fills its slot. */
export const newsImageSrcSet=(display:string)=>NEWS_IMAGE_WIDTHS.map((width)=>`${newsImageAt(display,width)} ${width}w`).join(", ");

/** The address a page uses to show the picture (this site's own image route), or null when it may not be shown. */
export function displayableNewsImage(url:string|null|undefined):string|null{
  const allowed=allowedNewsImage(url);
  return allowed?`${NEWS_IMAGE_ROUTE}?src=${encodeURIComponent(allowed)}`:null;
}
