import {PLATFORM_NAMES,type Content,type Platform} from "./content";

// The playbook's standing rules, checked on every version and shown to the owner on the review page. They are flags,
// never blocks: the owner can accept a post that breaks a rule on purpose (for example a one-off Facebook exception).
// Source of the rules: frontier-drift-social-playbook.md in the shared notes folder, and the owner's standing rules
// relayed with the app's brief (1 Jan 2027).

export type FlagLevel="problem"|"check";
export interface Flag{level:FlagLevel;rule:string;message:string}

export const CENTRAL_TIME_ZONE="America/Chicago";

// Any #word or #number counts, #2045 included: the playbook allows no hashtags at all. "#1" is flagged too, which is
// rare in our copy and easy to accept on purpose.
const HASHTAG=/(^|[^\p{L}\p{N}_&/#])#[\p{L}\p{N}_]+/u;
const URL_LIKE=/(https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(org|com|net|io|ai|dev|co|app|news|info|us)\b(\/\S*)?/i;
// What X turns into a link, and then charges as a post with a link: a web address, or a bare name such as Nippon.com.
// Any two-letter ending counts, since those are country domains, except js and ts (Node.js). One-letter parts (U.S.) don't.
const X_ENDINGS="com|org|net|edu|gov|mil|int|info|biz|news|app|dev|cloud|tech|xyz|online|site|store|blog|energy|space|global|world|today|media|studio|design|agency|live|games|science|systems|solutions|network|digital|earth|build|green|page|link|(?!js|ts)[a-z]{2}";
const X_LINK=new RegExp(`https?://\\S+|(?<![\\p{L}\\p{N}_@.-])(?:[\\p{L}\\p{N}](?:[\\p{L}\\p{N}-]*[\\p{L}\\p{N}])?\\.)+(?:${X_ENDINGS})(?![\\p{L}\\p{N}_-])(?:/\\S*)?`,"iu");
/** The first link or web address X would find in this text, or null. */
export const xLink=(text:string):string|null=>X_LINK.exec(text)?.[0]??null;
const AI_WORDING=/\b(ai[- ]generated|generated (with|by) ai|made with ai|midjourney|higgsfield|illustration of|rendered (with|by) ai)\b/i;
const ALT_OPENERS=/^\s*(an? )?(image|photo|picture|illustration|render) (of|showing)\b/i;

// Common British spellings and the American form, matched as whole words. The list is short on purpose: it catches
// the usual slips, not every variant.
const BRITISH:Record<string,string>={
  colour:"color",colours:"colors",coloured:"colored",favourite:"favorite",favourites:"favorites",honour:"honor",labour:"labor",
  behaviour:"behavior",behaviours:"behaviors",neighbour:"neighbor",neighbours:"neighbors",neighbourhood:"neighborhood",
  centre:"center",centres:"centers",metre:"meter",metres:"meters",kilometre:"kilometer",kilometres:"kilometers",theatre:"theater",
  organisation:"organization",organisations:"organizations",organise:"organize",organised:"organized",realise:"realize",realised:"realized",
  recognise:"recognize",recognised:"recognized",analyse:"analyze",analysed:"analyzed",prioritise:"prioritize",optimise:"optimize",
  optimised:"optimized",criticise:"criticize",apologise:"apologize",authorise:"authorize",authorised:"authorized",
  defence:"defense",licence:"license",offence:"offense",programme:"program",programmes:"programs",catalogue:"catalog",
  travelling:"traveling",travelled:"traveled",modelling:"modeling",modelled:"modeled",cancelled:"canceled",labelled:"labeled",
  grey:"gray",tyre:"tire",tyres:"tires",aluminium:"aluminum",jewellery:"jewelry",cheque:"check",whilst:"while",amongst:"among",
};
const BRITISH_WORD=new RegExp(`\\b(${Object.keys(BRITISH).join("|")})\\b`,"gi");

// A figure that needs a source: any number except a bare year such as 2045.
const FIGURE=/(^|[^\p{L}\p{N}])(?!(?:19|20)\d{2}(?!\p{N}|[.,]\p{N}|%))\d[\d,.]*/u;

/** Characters as people count them: code points, so an emoji is one. Spaces and line breaks count. */
export const characters=(value:string)=>[...value].length;

/**
 * Best-practice lengths per platform (owner rule, 2 Jan 2027: keep each caption within its platform's best practice).
 * Instagram and Facebook: Meta's 125-character primary-text spec, after which the feed cuts the text off. X: the
 * standard 280. YouTube: the title's hard limit of 100, and 280 as our own cap on the description.
 */
export const LENGTH_LIMITS=[
  {rule:"x-length",field:"x",name:"The X post",max:280,why:""},
  {rule:"instagram-length",field:"instagram",name:"The Instagram caption",max:125,why:"Meta's primary-text spec"},
  {rule:"facebook-length",field:"facebook",name:"The Facebook post",max:125,why:"Meta's primary-text spec"},
  {rule:"youtube-title-length",field:"youtubeTitle",name:"The YouTube title",max:100,why:"YouTube's limit"},
  {rule:"youtube-description-length",field:"youtube",name:"The YouTube description",max:280,why:"our own cap"},
] as const satisfies readonly {rule:string;field:Platform|"youtubeTitle";name:string;max:number;why:string}[];

/** The posting time in US Central: weekday (0 = Sunday), hour and minute. */
export function centralParts(iso:string):{weekday:number;hour:number;minute:number}{
  const parts=new Intl.DateTimeFormat("en-US",{timeZone:CENTRAL_TIME_ZONE,weekday:"short",hour:"numeric",minute:"numeric",hourCycle:"h23"}).formatToParts(new Date(iso));
  const get=(type:string)=>parts.find((p)=>p.type===type)?.value??"";
  return {weekday:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(get("weekday")),hour:Number(get("hour")),minute:Number(get("minute"))};
}

export function formatCentral(iso:string):string{
  return new Intl.DateTimeFormat("en-US",{timeZone:CENTRAL_TIME_ZONE,weekday:"short",month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(new Date(iso));
}

const ratioIs=(w:number,h:number,rw:number,rh:number)=>w*rh===h*rw;

/** Every rule the content breaks, worst first. `now` decides only the "planned time has passed" flag. */
export function checkContent(c:Content,now:Date=new Date()):Flag[]{
  const flags:Flag[]=[];
  const add=(level:FlagLevel,rule:string,message:string)=>flags.push({level,rule,message});
  const captions=Object.entries(c.captions) as [Platform,string][];
  const texts:[string,string][]=[...captions.map(([p,v])=>[`${PLATFORM_NAMES[p]} caption`,v] as [string,string]),...(c.youtubeTitle?[["YouTube title",c.youtubeTitle] as [string,string]]:[])];
  const videos=c.media.filter((m)=>m.mime==="video/mp4");

  // Captions
  for(const [where,value] of texts){
    if(HASHTAG.test(value))add("problem","no-hashtags",`${where} has a hashtag. No hashtags on any platform (owner, 30 Dec 2026).`);
    if(AI_WORDING.test(value))add("problem","no-ai-wording",`${where} mentions AI generation. The platform AI label is the only disclosure: no AI wording in captions.`);
    if(value.includes("\u2014"))add("check","sound-human",`${where} has an em dash, a common sign of AI copy in the playbook.`);
    const british=[...new Set([...value.matchAll(BRITISH_WORD)].map((m)=>m[0].toLowerCase()))];
    if(british.length)add("problem","american-spelling",`${where} uses British spelling: ${british.map((w)=>`"${w}" (use "${BRITISH[w]}")`).join(", ")}.`);
  }
  if(c.captions.instagram!==undefined&&URL_LIKE.test(c.captions.instagram))add("problem","no-instagram-urls","The Instagram caption has a URL. Instagram captions carry no URLs: write \"Link in bio\".");
  const link=c.captions.x===undefined?null:xLink(c.captions.x);
  if(link)add("problem","no-x-links",`The X post has a link or web address (“${link}”). No links in X posts (owner, 2 Jan 2027): X charges $0.20 for a post with one instead of $0.015. Reword it.`);
  // Length: each platform's best-practice count, in characters including spaces and line breaks (owner, 2 Jan 2027).
  for(const limit of LENGTH_LIMITS){
    const value=limit.field==="youtubeTitle"?c.youtubeTitle:c.captions[limit.field];
    const count=value===undefined?0:characters(value);
    if(count>limit.max)add("problem",limit.rule,`${limit.name} is ${count} characters. Keep it within ${limit.max}${limit.why?` (${limit.why})`:""}.`);
  }
  for(const [p,value] of captions)if(c.placement!=="story"&&!value.trim())add("check","empty-caption",`The ${PLATFORM_NAMES[p]} caption is empty.`);

  // Alt text
  c.media.forEach((m,i)=>{
    const which=c.media.length>1?`Slide ${i+1}`:"The image";
    if(m.mime==="video/mp4")return;
    if(!m.alt.trim())add("problem","alt-text",`${which} has no alt text. Alt text goes on every image, on every platform.`);
    else if(ALT_OPENERS.test(m.alt))add("check","alt-text",`${which}'s alt text starts with "image of" or similar. Just describe the scene.`);
    if(AI_WORDING.test(m.alt))add("problem","no-ai-wording",`${which}'s alt text mentions AI generation. No AI wording in alt text.`);
  });

  // Shape and size
  c.media.forEach((m,i)=>{
    const which=c.media.length>1?`Slide ${i+1}`:m.mime==="video/mp4"?"The video":"The image";
    const size=`${m.width}×${m.height}`;
    if(m.width>=m.height)add("problem","vertical-only",`${which} is ${m.width===m.height?"square":"landscape"} (${size}). Vertical only: 4:5 stills, 9:16 reels and stories.`);
    else if(c.placement==="feed"){
      if(m.mime==="video/mp4")add("problem","feed-video","A feed post holds stills. Post video as a reel.");
      else if(!ratioIs(m.width,m.height,4,5))add("problem","aspect",`${which} is ${size}, not 4:5. Feed stills are 4:5 (1080×1350).`);
      else if(m.width!==1080)add("check","size",`${which} is ${size}. Feed stills are normally 1080×1350.`);
    }else if(!ratioIs(m.width,m.height,9,16))add("problem","aspect",`${which} is ${size}, not 9:16. Reels and stories are 9:16.`);
    else if(m.width<1080)add("check","size",`${which} is ${size}, below 1080×1920.`);
  });
  for(const m of videos)if(m.durationMs!==null&&m.durationMs>90_000)add("check","reel-length",`The video runs ${Math.round(m.durationMs/1000)} seconds.`);
  if(c.platforms.includes("x")&&c.media.length>4)add("check","x-images",`X takes 4 images per post. Slides 5 to ${c.media.length} go in a reply.`);

  // Facebook: no 2045 gallery photos and no video unless the owner asks.
  if(c.platforms.includes("facebook")){
    if(c.series==="2045")add("problem","facebook-2045","Facebook gets no 2045 gallery photos unless the owner asks for this one.");
    if(videos.length)add("problem","facebook-video","Facebook gets no video unless the owner asks for this one.");
  }

  // Labels and sources
  if(!c.aiLabel&&(c.series==="2045"||c.placement==="reel"))add("problem","ai-label","The AI label is off. 2045 images and rendered reels carry the platform AI label.");
  if(c.series==="news"){
    if(c.sources.length===0)add("problem","sources","A news item needs its sources, each with publisher and date.");
  }else if(c.sources.length===0&&FIGURE.test(texts.map(([,v])=>v).join(" ")))add("check","sources","The text has numbers but no sources are listed.");

  // Cadence, in US Central
  const at=centralParts(c.plannedAt);
  const clock=`${at.hour}:${String(at.minute).padStart(2,"0")}`;
  if(c.series==="2045"&&c.placement==="feed"&&!(at.hour===12&&at.minute===0))add("check","cadence",`2045 stills go out at 12:00 PM Central. This one is planned for ${clock}.`);
  if(c.placement==="reel"&&!(at.hour===18&&at.minute===0))add("check","cadence",`Reels go out at 6:00 PM Central. This one is planned for ${clock}.`);
  if(c.series==="news"&&c.placement==="feed"&&!([2,4,6].includes(at.weekday)&&at.hour===9&&at.minute===0))add("check","cadence","News goes out Tuesday, Thursday and Saturday at 9:00 AM Central. Fine for breaking news.");
  if(new Date(c.plannedAt).getTime()<now.getTime())add("problem","planned-time","The planned time has passed.");

  return flags.sort((a,b)=>a.level===b.level?0:a.level==="problem"?-1:1);
}
