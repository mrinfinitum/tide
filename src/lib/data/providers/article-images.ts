import "server-only";
import {articleDescriptionFromHtml,articleImageFromHtml,frontPageOf,readableArticleUrl,storySpecificDescription,storySpecificImage} from "@/lib/news/article-image";

// Reads a publisher's article page to find the picture and description it chose for link previews (og:image and
// og:description). Only the start of the
// page is read, redirects are followed by hand so every hop is checked again, and nothing is stored here: the job
// records the result with the time it was read.
const USER_AGENT="FrontierDrift-build/1.0 (https://frontierdrift.org)";
const MAX_BYTES=400_000;
const MAX_REDIRECTS=3;
const TIMEOUT_MS=8_000;

/** The page's HTML up to the end of its head (at most MAX_BYTES), or null when it is not a readable HTML page. */
async function readHead(start:URL):Promise<{html:string;finalUrl:string}|null>{
  let url=start;
  for(let hop=0;hop<=MAX_REDIRECTS;hop++){
    const response=await fetch(url,{headers:{accept:"text/html,application/xhtml+xml","user-agent":USER_AGENT},redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(TIMEOUT_MS)});
    if(response.status>=300&&response.status<400){
      const next=response.headers.get("location");
      await response.body?.cancel();
      const checked=next?readableArticleUrl(new URL(next,url).href):null;
      if(!checked)return null;
      url=checked;continue;
    }
    if(!response.ok||!/text\/html|application\/xhtml/i.test(response.headers.get("content-type")??"")){await response.body?.cancel();return null;}
    const reader=response.body?.getReader();
    if(!reader)return null;
    const decoder=new TextDecoder();
    let html="";
    while(html.length<MAX_BYTES){
      const {done,value}=await reader.read();
      if(done)break;
      html+=decoder.decode(value,{stream:true});
      if(/<\/head>/i.test(html))break;
    }
    await reader.cancel().catch(()=>{});
    return {html,finalUrl:url.href};
  }
  return null;
}

export interface ArticleImageResult {
  /** The story-specific picture, or null when the page offered none (or only the site's default share image). */
  imageUrl:string|null;
  /** The publisher's own description of the story, or null when the page offered none (or only the site's tagline). */
  description:string|null;
  /** Why no picture was taken, for the run log. */
  reason:string|null;
}

/** Looks up the picture and description for each story URL, a few at a time. The front page of each site is read once per call to
 *  recognise a site-wide default share image. Failures are reported per story and never stop the others. */
export async function findArticleImages(urls:readonly string[],{concurrency=6,deadline=Date.now()+45_000}:{concurrency?:number;deadline?:number}={}):Promise<Map<string,ArticleImageResult>>{
  const results=new Map<string,ArticleImageResult>();
  const frontPages=new Map<string,Promise<{image:string|null;description:string|null}>>();
  const frontPage=(page:URL)=>{
    const key=frontPageOf(page);
    if(!frontPages.has(key))frontPages.set(key,readHead(new URL(key))
      .then((head)=>head?{image:articleImageFromHtml(head.html,head.finalUrl),description:articleDescriptionFromHtml(head.html)}:{image:null,description:null})
      .catch(()=>({image:null,description:null})));
    return frontPages.get(key)!;
  };
  const queue=[...new Set(urls)];
  async function worker(){
    for(let url=queue.shift();url!==undefined;url=queue.shift()){
      if(Date.now()>deadline)return;
      const page=readableArticleUrl(url);
      if(!page){results.set(url,{imageUrl:null,description:null,reason:"not a readable article page"});continue;}
      try{
        const head=await readHead(page);
        if(!head){results.set(url,{imageUrl:null,description:null,reason:"page could not be read as HTML"});continue;}
        const found=articleImageFromHtml(head.html,head.finalUrl);
        const foundDescription=articleDescriptionFromHtml(head.html);
        const front=found||foundDescription?await frontPage(page):null;
        const imageUrl=storySpecificImage(found,front?.image??null);
        const description=storySpecificDescription(foundDescription,front?.description??null);
        results.set(url,{imageUrl,description,reason:imageUrl?null:found?"only the site's default share image":"no preview image on the page"});
      }catch(error){
        results.set(url,{imageUrl:null,description:null,reason:error instanceof Error?error.message:"fetch failed"});
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(concurrency,queue.length)},worker));
  return results;
}
