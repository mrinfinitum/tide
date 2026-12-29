// Publisher image servers whose feed images the news pages may show. They are fetched and resized by this
// site's own image optimizer (/_next/image), so visitors' browsers never contact the publishers, and the
// optimizer refuses any other host. next.config.ts builds remotePatterns from this list; the page checks
// each image against it, and a story whose image is from anywhere else is shown without one.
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
];

function matches(pattern:string,path:string){
  const prefix=pattern.replace(/\/\*\*$/,"/");
  return path.startsWith(prefix);
}

/** The URL when the news pages may show it, otherwise null. */
export function displayableNewsImage(url:string|null|undefined):string|null{
  if(!url)return null;
  try{
    const parsed=new URL(url);
    if(parsed.protocol!=="https:"||parsed.port)return null;
    return NEWS_IMAGE_HOSTS.some((host)=>host.hostname===parsed.hostname&&matches(host.pathname,parsed.pathname))?url:null;
  }catch{return null;}
}
