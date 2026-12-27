// Builds a public profile for each tracked entity from Wikipedia, Wikidata and Wikimedia Commons:
// a short Wikipedia summary, a few Wikidata facts, an image gallery and any videos.
//
//   node scripts/fetch-entity-profiles.ts            fetch anything missing
//   node scripts/fetch-entity-profiles.ts --refresh  fetch everything again
//   node scripts/fetch-entity-profiles.ts elon-musk  fetch one entity (implies refresh)
//
// Everything keeps its source and retrieval time (src/lib/frontier/entity-profiles.json). Gallery images
// are self-hosted under public/entities/gallery/ at a modest size, so pages stay first-party. Videos are
// too large to host: the manifest keeps their Commons URLs, and the page streams them only on play.
// Nothing is invented: an entity with no Wikipedia article, images or videos simply has none.
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {join} from "node:path";
import {ENTITIES} from "../src/lib/frontier/entities.ts";
import {galleryImageAllowed} from "../src/lib/content/sexual-content.ts";

const ROOT=new URL("..",import.meta.url).pathname;
const GALLERY_DIR=join(ROOT,"public/entities/gallery");
const MANIFEST=join(ROOT,"src/lib/frontier/entity-profiles.json");
const HEADERS={"User-Agent":"FrontierDrift-build/1.0 (https://frontierdrift.org)"};
const THUMB=640; // fetched size; re-encoded below to OUT_WIDTH
const OUT_WIDTH=480;
const MAX_IMAGES=8;
const MAX_VIDEOS=4;
const MAX_BYTES=600_000; // of the fetched thumbnail, before re-encoding
const IMAGE_TYPES:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
const VIDEO_TYPES=new Set(["video/webm","video/ogg","application/ogg"]);
// Commons files left out of galleries on purpose: real and sourced, but distressing or misleading without the
// article's context (court exhibits, AI-generated fakes of real people), or promotional tutorials.
const LEFT_OUT=new Set([
  "Character.AI lawsuit screenshot.png",
  "Trump’s arrest (2).jpg","Pope Francis in puffy winter jacket.jpg",
  "Create Jaw-Dropping Fantasy Art with Midjourney V5 and ChatGPT - Step By Step Tutorial.webm",
  "Stability AI launches AI-powered music generator – Stable Audio (Tutorial).webm",
  "Udio Tutorial - How To Make A Full Song - Detailed Guide.webm","Udio Sound Produktion lernen – Tutorial auf Deutsch.webm",
  // Holographic displays: stock concept composites and 3D renders of "holograms", not real holograms or displays.
  "Doctors using transparent tablet with hologram medical technology (50812636116).jpg","Soldier using virtual tablet hologram army technology (50810306376).jpg",
  "Hologram Earth (14676390490).jpg","Hologram Mars (14863401192).jpg","Hologram Moon (14677101899).jpg",
  // Real holograms, but anti-forgery features on cards and banknotes rather than displays.
  "Visa Dove Hologram Rainbow.jpg","£20 Holograms - Flickr - austinevan.jpg",
  // Kardashev scale: artist's renderings (an asteroid impact, a quasar), not photographs or data.
  "Impact event.jpg","Gb1508 illustration.jpg",
]);

interface Media{
  file:string; sourcePage:string; license:string; licenseUrl:string|null; artist:string; caption:string; retrievedAt:string;
}
interface GalleryImage extends Media{src:string;width:number;height:number}
interface Video extends Media{url:string;mime:string;poster:string|null;durationSeconds:number|null}
interface Fact{label:string;value:string;property:string}
interface Profile{
  slug:string; wikidata:string;
  description:string|null;
  summary:{text:string;title:string;url:string;license:"CC BY-SA 4.0";licenseUrl:string;retrievedAt:string;sha256:string}|null;
  facts:Fact[]; website:string|null; commonsCategory:string|null;
  images:GalleryImage[]; videos:Video[];
  retrievedAt:string;
}

// sharp ships with Next.js; when present, gallery files are re-encoded to small WebP. Without it they are kept as fetched.
const sharp:any=await import("sharp").then((m)=>m.default).catch(()=>null);
async function encode(bytes:Buffer):Promise<{bytes:Buffer;ext:string;width:number;height:number}|null>{
  if(!sharp)return null;
  const out=await sharp(bytes).rotate().resize({width:OUT_WIDTH,withoutEnlargement:true}).webp({quality:72}).toBuffer({resolveWithObject:true});
  return {bytes:out.data,ext:"webp",width:out.info.width,height:out.info.height};
}

const sleep=(ms:number)=>new Promise((resolve)=>setTimeout(resolve,ms));
const plain=(html:string|undefined)=>(html??"").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,"\"").replace(/&#039;/g,"'").replace(/\s+/g," ").trim();

async function json(url:string):Promise<any>{
  for(let attempt=0;attempt<4;attempt++){
    const res=await fetch(url,{headers:HEADERS});
    if(res.ok)return res.json();
    if(res.status===404)return null;
    if(res.status!==429&&res.status<500)throw new Error(`${res.status} ${url}`);
    await sleep(2500*(attempt+1));
  }
  throw new Error(`gave up on ${url}`);
}

const best=(claims:any[]|undefined)=>{
  const list=(claims??[]).filter((c)=>c.rank!=="deprecated");
  return list.find((c)=>c.rank==="preferred")??list[0];
};
const timeValue=(claim:any)=>{
  const v=claim?.mainsnak?.datavalue?.value;
  if(!v?.time)return null;
  const [, year, month, day]=/^\+?(-?\d+)-(\d\d)-(\d\d)/.exec(v.time)??[];
  if(!year)return null;
  return v.precision>=11?`${year}-${month}-${day}`:v.precision===10?`${year}-${month}`:year;
};

// Facts worth showing, by property. Entity-valued ones are resolved to English labels.
const FACTS:[string,string,"time"|"item"|"quantity"][]=[
  ["P569","Born","time"],["P571","Founded","time"],["P577","First released","time"],
  ["P112","Founded by","item"],["P169","Chief executive","item"],["P159","Headquarters","item"],
  ["P17","Country","item"],["P452","Industry","item"],["P176","Developer","item"],["P178","Developer","item"],
  ["P108","Employer","item"],["P1128","Employees","quantity"],
];

async function labels(ids:string[]):Promise<Record<string,string>>{
  const out:Record<string,string>={};
  for(let i=0;i<ids.length;i+=40){
    const data=await json(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels&languages=en&ids=${ids.slice(i,i+40).join("|")}`);
    for(const [id,entity] of Object.entries<any>(data?.entities??{}))if(entity.labels?.en)out[id]=entity.labels.en.value;
    await sleep(300);
  }
  return out;
}

async function commonsInfo(titles:string[],width:number):Promise<any[]>{
  if(!titles.length)return [];
  const data=await json(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|mime|size|extmetadata|mediatype&iiextmetadatalanguage=en&iiurlwidth=${width}&titles=${titles.map((t)=>encodeURIComponent(t)).join("|")}`);
  return Object.values<any>(data?.query?.pages??{}).filter((p)=>p.imageinfo?.[0]);
}

const mediaFields=(page:any):Media=>{
  const ii=page.imageinfo[0], meta=ii.extmetadata??{};
  return {
    file:page.title.replace(/^File:/,""), sourcePage:ii.descriptionurl,
    license:plain(meta.LicenseShortName?.value)||"see source", licenseUrl:meta.LicenseUrl?.value??null,
    artist:plain(meta.Artist?.value).slice(0,160)||"unknown",
    caption:(plain(meta.ImageDescription?.value)||page.title.replace(/^File:/,"").replace(/\.[a-z0-9]+$/i,"").replace(/_/g," ")).slice(0,200),
    retrievedAt:new Date().toISOString(),
  };
};

async function profile(slug:string,qid:string,aliases:readonly string[],person=false,extra:{categories?:readonly string[];phrases?:readonly string[]}={}):Promise<Profile>{
  const data=await json(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|descriptions|sitelinks&languages=en&sitefilter=enwiki&ids=${qid}`);
  const entity=data?.entities?.[qid];
  if(!entity)throw new Error(`no Wikidata item ${qid}`);
  const claims=entity.claims??{};
  const retrievedAt=new Date().toISOString();

  // Wikipedia summary (CC BY-SA 4.0), through the English sitelink.
  let summary:Profile["summary"]=null;
  const title=entity.sitelinks?.enwiki?.title;
  if(title){
    const s=await json(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g,"_"))}`);
    if(s?.extract)summary={text:s.extract,title:s.title,url:s.content_urls?.desktop?.page??`https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
      license:"CC BY-SA 4.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/4.0/",retrievedAt,sha256:createHash("sha256").update(s.extract).digest("hex")};
    await sleep(300);
  }

  // Facts.
  const wanted=FACTS.map(([p,label,kind])=>({p,label,kind,claim:best(claims[p])})).filter((f)=>f.claim);
  const itemIds=wanted.filter((f)=>f.kind==="item").map((f)=>f.claim.mainsnak?.datavalue?.value?.id).filter(Boolean);
  const names=await labels([...new Set<string>(itemIds)]);
  const facts:Fact[]=[];
  const seen=new Set<string>();
  for(const f of wanted){
    const v=f.claim.mainsnak?.datavalue?.value;
    const value=f.kind==="time"?timeValue(f.claim):f.kind==="item"?names[v?.id]:v?.amount?Number(v.amount).toLocaleString("en-US"):null;
    if(!value||seen.has(f.label))continue;
    seen.add(f.label);
    facts.push({label:f.label,value,property:f.p});
  }
  const website=best(claims.P856)?.mainsnak?.datavalue?.value??null;
  const commonsCategory=best(claims.P373)?.mainsnak?.datavalue?.value??null;

  // Files, best first: Wikidata's own image and video claims, then the media the Wikipedia article itself
  // shows (chosen by its editors, with their captions), then photographs from the Commons category.
  const curated=new Map<string,string>(); // file title -> caption
  // Titles are normalised to spaces: Wikidata spells file names with spaces, Wikipedia with underscores.
  const norm=(title:string)=>title.replace(/_/g," ");
  for(const p of ["P18","P10"])for(const c of claims[p]??[])if(c.rank!=="deprecated"&&c.mainsnak?.datavalue?.value)curated.set(norm(`File:${c.mainsnak.datavalue.value}`),"");
  if(title){
    const media=await json(`https://en.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(title.replace(/ /g,"_"))}`);
    for(const item of media?.items??[])if((item.type==="image"||item.type==="video")&&item.title){const t=norm(item.title);const caption=plain(item.caption?.text??"");if(!curated.get(t))curated.set(t,caption);}
    await sleep(300);
  }
  const fromCategory=new Set<string>();
  // The item's own Commons category, plus any the entity names (galleryCategories) for topics Wikidata gives none.
  for(const category of [...new Set([...(commonsCategory?[commonsCategory]:[]),...(extra.categories??[])])]){
    const members=await json(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=categorymembers&cmtype=file&cmlimit=60&cmtitle=${encodeURIComponent(`Category:${category}`)}`);
    // Category files must name the entity: categories collect loosely related material (an "Anthropic"
    // category can hold ancient textiles), so a file only qualifies when its title mentions the entity.
    // Case-sensitive, like the tracker's own aliases: "Anthropic" the company, not "an anthropic figure".
    const words=(t:string)=>` ${t.replace(/[^A-Za-z0-9]+/g," ")} `;
    // A topic's case-insensitive phrases ("holograms?") count too, matched the way the tracker matches headlines.
    const phrases=(extra.phrases??[]).map((p)=>new RegExp(`(?<![A-Za-z0-9])(?:${p})(?![A-Za-z0-9])`,"i"));
    const mentions=(t:string)=>aliases.some((n)=>words(t).includes(words(n)))||phrases.some((r)=>r.test(t.replace(/[_]/g," ")));
    for(const m of members?.query?.categorymembers??[])if(!curated.has(norm(m.title))&&mentions(m.title))fromCategory.add(norm(m.title));
    await sleep(300);
  }
  const ordered=[...curated.keys(),...fromCategory];
  const byTitle=new Map<string,any>();
  for(let i=0;i<ordered.length;i+=25){for(const page of await commonsInfo(ordered.slice(i,i+25),THUMB))byTitle.set(page.title,page);await sleep(300);}
  let pages=ordered.map((t)=>byTitle.get(t)).filter(Boolean);
  // People: a gallery must show the person. An article's images include other people (an actor who played
  // them, a politician they met) and places (their school), and a caption naming them proves nothing. So
  // beyond Wikidata's own image, a file qualifies only when its title names them, or when Commons' structured
  // data says it depicts them (P180 = their Wikidata item).
  if(person){
    const surname=aliases[0].trim().split(/\s+/).at(-1)!.toLowerCase();
    const names=new Set([surname,...aliases.filter((a)=>/\s/.test(a)).map((a)=>a.toLowerCase())]);
    const titleNames=(t:string)=>{const w=` ${t.toLowerCase().replace(/^file:/,"").replace(/[^a-z0-9]+/g," ")} `;return [...names].some((n)=>w.includes(` ${n.replace(/[^a-z0-9]+/g," ").trim()} `));};
    const own=new Set([...(claims.P18??[]),...(claims.P10??[])].map((c:any)=>norm(`File:${c.mainsnak?.datavalue?.value??""}`)));
    const depicts=new Set<string>();
    const ids=pages.map((page:any)=>`M${page.pageid}`);
    for(let i=0;i<ids.length;i+=40){
      const media=await json(`https://commons.wikimedia.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${ids.slice(i,i+40).join("|")}`);
      for(const [mid,entity] of Object.entries<any>(media?.entities??{}))if((entity.statements?.P180??[]).some((st:any)=>st.mainsnak?.datavalue?.value?.id===qid))depicts.add(mid);
      await sleep(300);
    }
    pages=pages.filter((page:any)=>own.has(page.title)||titleNames(page.title)||depicts.has(`M${page.pageid}`));
  }
  const images:GalleryImage[]=[];
  const videos:Video[]=[];
  const seenCaptions=new Set<string>();
  await mkdir(GALLERY_DIR,{recursive:true});
  for(const page of pages){
    if(LEFT_OUT.has(String(page.title).replace(/^File:/,"")))continue;
    // Sexualized pictures never, and product galleries (Grok) show only the product: lib/content/sexual-content.ts.
    if(!galleryImageAllowed(slug,{caption:curated.get(page.title)||mediaFields(page).caption,file:mediaFields(page).file}))continue;
    const ii=page.imageinfo[0];
    if(VIDEO_TYPES.has(ii.mime)&&videos.length<MAX_VIDEOS){
      const own=curated.get(page.title);
      videos.push({...mediaFields(page),...(own&&own.length>=16?{caption:own.slice(0,200)}:{}),url:ii.url,mime:ii.mime==="application/ogg"?"video/ogg":ii.mime,poster:null,durationSeconds:typeof ii.duration==="number"?Math.round(ii.duration):null});
      continue;
    }
    const ext=IMAGE_TYPES[ii.mime];
    const isCurated=curated.has(page.title);
    // Photographs only: no SVG or GIF; from the Commons category, JPEG only (PNGs there are mostly charts and
    // screenshots); nothing tiny; no near-duplicates (same caption).
    if(!ext||images.length>=MAX_IMAGES||!ii.thumburl||ii.width<400||ii.height<300)continue;
    if(!isCurated&&ii.mime!=="image/jpeg")continue;
    const caption=(curated.get(page.title)||mediaFields(page).caption).toLowerCase().slice(0,60);
    if(seenCaptions.has(caption))continue;
    seenCaptions.add(caption);
    const res=await fetch(ii.thumburl,{headers:HEADERS});
    const type=(res.headers.get("content-type")??"").split(";")[0];
    if(!res.ok||!IMAGE_TYPES[type])continue;
    const raw=Buffer.from(await res.arrayBuffer());
    if(raw.length>MAX_BYTES)continue;
    const encoded=await encode(raw);
    const name=`${slug}-${createHash("sha256").update(page.title).digest("hex").slice(0,10)}.${encoded?.ext??IMAGE_TYPES[type]}`;
    await writeFile(join(GALLERY_DIR,name),encoded?.bytes??raw);
    const fields=mediaFields(page);
    const own=curated.get(page.title);
    images.push({...fields,caption:own&&own.length>=16?own.slice(0,200):fields.caption,src:`/entities/gallery/${name}`,width:encoded?.width??ii.thumbwidth,height:encoded?.height??ii.thumbheight});
    await sleep(250);
  }

  // A still for each video, self-hosted like the gallery (Commons renders one for video files).
  for(const video of videos){
    const [page]=await commonsInfo([`File:${video.file}`],THUMB);
    const thumb=page?.imageinfo?.[0]?.thumburl;
    if(!thumb)continue;
    const res=await fetch(thumb,{headers:HEADERS});
    const type=(res.headers.get("content-type")??"").split(";")[0];
    if(!res.ok||!IMAGE_TYPES[type])continue;
    const raw=Buffer.from(await res.arrayBuffer());
    const encoded=await encode(raw);
    const name=`${slug}-video-${createHash("sha256").update(video.file).digest("hex").slice(0,10)}.${encoded?.ext??IMAGE_TYPES[type]}`;
    await writeFile(join(GALLERY_DIR,name),encoded?.bytes??raw);
    video.poster=`/entities/gallery/${name}`;
    await sleep(250);
  }

  return {slug,wikidata:qid,description:entity.descriptions?.en?.value??null,summary,facts,website,commonsCategory,images,videos,retrievedAt};
}

const args=process.argv.slice(2);
const only=args.filter((a)=>!a.startsWith("--"));
const refresh=args.includes("--refresh")||only.length>0;
const manifest:{note:string;profiles:Record<string,Profile>}=existsSync(MANIFEST)?JSON.parse(await readFile(MANIFEST,"utf8")):{note:"",profiles:{}};
manifest.note="Generated by scripts/fetch-entity-profiles.ts from Wikipedia, Wikidata and Wikimedia Commons. Do not edit by hand.";
for(const entity of ENTITIES){
  if(only.length&&!only.includes(entity.slug))continue;
  const qid=entity.profileWikidata??entity.wikidata?.[0];
  if(!qid)continue;
  if(manifest.profiles[entity.slug]&&!refresh)continue;
  try{
    const p=await profile(entity.slug,qid,[entity.name,...entity.aliases],entity.group==="leaders",{categories:entity.galleryCategories,phrases:entity.caseInsensitive});
    manifest.profiles[entity.slug]=p;
    console.log(`${entity.slug}: summary ${p.summary?"yes":"no"}, ${p.facts.length} facts, ${p.images.length} images, ${p.videos.length} videos`);
    await writeFile(MANIFEST,JSON.stringify({...manifest,profiles:Object.fromEntries(Object.entries(manifest.profiles).sort(([a],[b])=>a.localeCompare(b)))},null,2)+"\n");
  }catch(error){console.warn(`${entity.slug}: ${(error as Error).message}`);}
  await sleep(500);
}
