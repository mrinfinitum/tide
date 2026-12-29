// Fetches a portrait or logo for each tracked entity (and the few logo-only companies listed in LOGO_ONLY) from Wikimedia Commons, via the Wikidata items
// listed in src/lib/frontier/entities.ts, and self-hosts it under public/entities/.
//
//   node scripts/fetch-entity-images.ts            fetch anything missing
//   node scripts/fetch-entity-images.ts --refresh  fetch everything again
//
// Every image keeps its source: the Commons file page, author, license and the retrieval time, written
// to src/lib/frontier/entity-images.json. People use their portrait (P18); everything else uses its
// logo (P154), falling back to a portrait. Entities with no usable image get a monogram on the page.
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import {join} from "node:path";
import {ENTITIES} from "../src/lib/frontier/entities.ts";

const ROOT=new URL("..",import.meta.url).pathname;
const OUT_DIR=join(ROOT,"public/entities");
const MANIFEST=join(ROOT,"src/lib/frontier/entity-images.json");
const HEADERS={"User-Agent":"FrontierDrift-build/1.0 (https://frontierdrift.org)"};
const SIZE=160;
const MAX_BYTES=400_000;
const TYPES:Record<string,string>={"image/png":"png","image/jpeg":"jpg","image/webp":"webp"};

interface ImageEntry{
  src:string; kind:"portrait"|"logo"; width:number; height:number;
  wikidata:string; file:string; sourcePage:string; license:string; licenseUrl:string|null; artist:string; retrievedAt:string;
}

const sleep=(ms:number)=>new Promise((resolve)=>setTimeout(resolve,ms));
const plain=(html:string|undefined)=>(html??"").replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim();

async function json(url:string):Promise<any>{
  for(let attempt=0;attempt<4;attempt++){
    const res=await fetch(url,{headers:HEADERS});
    if(res.ok)return res.json();
    if(res.status!==429&&res.status<500)throw new Error(`${res.status} ${url}`);
    await sleep(2000*(attempt+1));
  }
  throw new Error(`gave up on ${url}`);
}

async function claimFile(qid:string,property:"P18"|"P154"):Promise<string|null>{
  const data=await json(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&entity=${qid}&property=${property}`);
  const claims=(data.claims?.[property]??[]) as any[];
  // Prefer the claim marked preferred, then the first normal one; skip deprecated claims.
  const best=claims.find((c)=>c.rank==="preferred")??claims.find((c)=>c.rank==="normal");
  return best?.mainsnak?.datavalue?.value??null;
}

async function fetchOne(slug:string,qids:readonly string[],person:boolean):Promise<ImageEntry|null>{
  const properties:("P18"|"P154")[]=person?["P18"]:["P154","P18"];
  for(const qid of qids)for(const property of properties){
    const file=await claimFile(qid,property);
    await sleep(400);
    if(!file)continue;
    const info=await json(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=${SIZE}&titles=${encodeURIComponent(`File:${file}`)}`);
    const page=Object.values(info.query?.pages??{})[0] as any;
    const ii=page?.imageinfo?.[0];
    if(!ii?.thumburl)continue;
    const meta=ii.extmetadata??{};
    const res=await fetch(ii.thumburl,{headers:HEADERS});
    const type=(res.headers.get("content-type")??"").split(";")[0];
    const ext=TYPES[type];
    if(!res.ok||!ext){console.warn(`  ${slug}: skipped ${file} (${res.status} ${type})`);continue;}
    const bytes=Buffer.from(await res.arrayBuffer());
    if(bytes.length>MAX_BYTES){console.warn(`  ${slug}: skipped ${file} (${bytes.length} bytes)`);continue;}
    const name=`${slug}.${ext}`;
    await writeFile(join(OUT_DIR,name),bytes);
    return {
      src:`/entities/${name}`, kind:property==="P18"?"portrait":"logo", width:ii.thumbwidth, height:ii.thumbheight,
      wikidata:qid, file, sourcePage:ii.descriptionurl, license:plain(meta.LicenseShortName?.value)||"see source",
      licenseUrl:meta.LicenseUrl?.value??null, artist:plain(meta.Artist?.value)||"unknown", retrievedAt:new Date().toISOString(),
    };
  }
  return null;
}

/** Wikidata portraits checked by eye and refused because the person cannot be recognized in them. These entities
 *  get a monogram instead, until Commons has a clear photo. */
const REFUSED:Record<string,string>={
  "mira-murati":"Guests at the 2026 Met Gala 274 (Mira Murati).jpg: seen from the side with her face hidden by her hair.",
};

/** Companies that pages name (as deal partners or project players) but the Tracker does not follow: logo only, so
 *  they get their own mark instead of a monogram without becoming Tracker profiles. */
const LOGO_ONLY:readonly {slug:string;wikidata:readonly string[];group:"companies"}[]=[
  {slug:"intel",wikidata:["Q248"],group:"companies"},
  {slug:"amd",wikidata:["Q128896"],group:"companies"},
  {slug:"coreweave",wikidata:["Q121875386"],group:"companies"},
];

const refresh=process.argv.includes("--refresh");
await mkdir(OUT_DIR,{recursive:true});
const manifest:{note:string;images:Record<string,ImageEntry>}=existsSync(MANIFEST)?JSON.parse(await readFile(MANIFEST,"utf8")):{note:"",images:{}};
manifest.note="Generated by scripts/fetch-entity-images.ts from Wikimedia Commons. Do not edit by hand.";
for(const entity of [...ENTITIES,...LOGO_ONLY]){
  if(!entity.wikidata?.length)continue;
  if(REFUSED[entity.slug]){delete manifest.images[entity.slug];console.log(`${entity.slug}: portrait refused (${REFUSED[entity.slug]}), monogram`);continue;}
  const have=manifest.images[entity.slug];
  if(have&&!refresh&&existsSync(join(ROOT,"public",have.src)))continue;
  try{
    const entry=await fetchOne(entity.slug,entity.wikidata,entity.group==="leaders");
    if(entry){manifest.images[entity.slug]=entry;console.log(`${entity.slug}: ${entry.kind} ${entry.file} (${entry.license})`);}
    else console.log(`${entity.slug}: no image on Wikidata, monogram`);
  }catch(error){console.warn(`${entity.slug}: ${(error as Error).message}`);}
}
manifest.images=Object.fromEntries(Object.entries(manifest.images).sort(([a],[b])=>a.localeCompare(b)));
await writeFile(MANIFEST,JSON.stringify(manifest,null,2)+"\n");
