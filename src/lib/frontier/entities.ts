// Free, deterministic entity tagging for the tracker: which companies, people, models, crypto assets
// and physical-AI programs a story names. Pure functions over title and summary text; no model calls.
import type {HueClass} from "./palette";

export const ENTITY_GROUPS=[
  {key:"leaders",title:"People",summary:"The founders, chief executives and researchers whose decisions and ideas move the field."},
  {key:"companies",title:"Big tech and labs",summary:"Platforms, labs and the companies building the compute underneath them."},
  {key:"models",title:"Models",summary:"Frontier and open-weight model families, US and Chinese, and the image, video and music models."},
  {key:"crypto",title:"Crypto and payments",summary:"Networks, stablecoins and exchanges where money meets software agents."},
  {key:"physical",title:"Physical AI",summary:"Companies taking AI into the physical world: robots, self-driving vehicles, factories, industry and 3D displays."},
  {key:"energy",title:"Energy",summary:"The power behind AI and future tech: the Kardashev scale, and the nuclear, fusion and geothermal companies signing deals to power data centers."},
] as const;
export type EntityGroup=(typeof ENTITY_GROUPS)[number]["key"];
/** Each group's identity hue (hue-1 … hue-6), in group order. */
// Kept free of imports: build scripts load this file directly with Node. Five groups, five hues (see palette.ts).
export const groupHue=(group:EntityGroup)=>`hue-${ENTITY_GROUPS.findIndex((g)=>g.key===group)+1}` as HueClass;

export interface EntityDefinition{
  slug:string;
  name:string;
  group:EntityGroup;
  /** Case-sensitive patterns unless flagged; each is wrapped in word boundaries. */
  aliases:readonly string[];
  caseInsensitive?:readonly string[];
  /** Phrases that cancel a match ("Amazon rainforest", "Optimus Prime"). */
  exclude?:readonly string[];
  /** The broader entity this one sits under in the tracker picker (a single stablecoin under Stablecoins). */
  parent?:string;
  /** Related entities, shown as context (e.g. companies a person runs). */
  related?:readonly string[];
  /** Replaces Wikidata's one-line description on the Tracker page when that description is wrong or garbled. */
  description?:string;
  /** Sourced one-line context, for entities readers may not know. */
  context?:{text:string;source:string;publisher:string;published:string};
  /** A page of this site devoted to the entity, linked first from its Tracker page. */
  page?:{href:string;label:string};
  /** Wikidata items whose portrait (P18) or logo (P154) represents this entity, first match wins.
   *  Read only by scripts/fetch-entity-images.ts; the page uses the self-hosted result. */
  wikidata?:readonly string[];
  /** Wikidata item for the entity's profile page (summary, facts, gallery), when it differs from wikidata[0].
   *  Read only by scripts/fetch-entity-profiles.ts. */
  profileWikidata?:string;
  /** Extra Wikimedia Commons categories for the profile gallery, for topics whose Wikidata item has none. Files still
   *  have to name the entity (an alias or case-insensitive phrase). Read only by scripts/fetch-entity-profiles.ts. */
  galleryCategories?:readonly string[];
}

export const ENTITIES:readonly EntityDefinition[]=[
  // People
  {slug:"elon-musk",name:"Elon Musk",group:"leaders",aliases:["Elon Musk","Musk"],exclude:["musk ox","muskrat"],related:["spacex","tesla","xai","grok","optimus"],wikidata:["Q317521"]},
  {slug:"jeff-bezos",name:"Jeff Bezos",group:"leaders",aliases:["Jeff Bezos","Bezos"],related:["amazon","blue-origin","project-prometheus"],wikidata:["Q312556"]},
  {slug:"mark-zuckerberg",name:"Mark Zuckerberg",group:"leaders",aliases:["Mark Zuckerberg","Zuckerberg"],related:["meta","llama"],wikidata:["Q36215"]},
  {slug:"sam-altman",name:"Sam Altman",group:"leaders",aliases:["Sam Altman","Altman"],related:["openai","chatgpt"],wikidata:["Q7407093"]},
  {slug:"sundar-pichai",name:"Sundar Pichai",group:"leaders",aliases:["Sundar Pichai","Pichai"],related:["google","gemini"],wikidata:["Q3503829"]},
  {slug:"dario-amodei",name:"Dario Amodei",group:"leaders",aliases:["Dario Amodei","Amodei"],related:["anthropic","claude"],wikidata:["Q103335665"]},
  {slug:"jensen-huang",name:"Jensen Huang",group:"leaders",aliases:["Jensen Huang"],related:["nvidia"],wikidata:["Q305177"]},
  {slug:"satya-nadella",name:"Satya Nadella",group:"leaders",aliases:["Satya Nadella","Nadella"],related:["microsoft"],wikidata:["Q7426870"],
    context:{text:"Microsoft's CEO. His essays name two frontiers, building more capable AI and building with it, and argue that more capable models alone won't produce better societies.",source:"https://snscratchpad.com/posts/a-golden-age-for-the-living/",publisher:"Satya Nadella, sn scratchpad",published:"2026-12-27"}},
  {slug:"demis-hassabis",name:"Demis Hassabis",group:"leaders",aliases:["Demis Hassabis","Hassabis"],related:["google","gemini"],wikidata:["Q3022141"]},
  {slug:"mustafa-suleyman",name:"Mustafa Suleyman",group:"leaders",aliases:["Mustafa Suleyman"],related:["microsoft"],wikidata:["Q16847797"]},
  {slug:"greg-brockman",name:"Greg Brockman",group:"leaders",aliases:["Greg Brockman"],related:["openai","chatgpt"],wikidata:["Q100604534"]},
  {slug:"daniela-amodei",name:"Daniela Amodei",group:"leaders",aliases:["Daniela Amodei"],related:["anthropic","claude"],wikidata:["Q119721378"]},
  {slug:"ilya-sutskever",name:"Ilya Sutskever",group:"leaders",aliases:["Ilya Sutskever","Sutskever"],wikidata:["Q21712134"]},
  {slug:"mira-murati",name:"Mira Murati",group:"leaders",aliases:["Mira Murati","Murati"],wikidata:["Q116706551"]},
  {slug:"andrej-karpathy",name:"Andrej Karpathy",group:"leaders",aliases:["Andrej Karpathy","Karpathy"],wikidata:["Q56037405"]},
  {slug:"liang-wenfeng",name:"Liang Wenfeng",group:"leaders",aliases:["Liang Wenfeng"],related:["deepseek-co","deepseek"],wikidata:["Q131847088"]},
  {slug:"arthur-mensch",name:"Arthur Mensch",group:"leaders",aliases:["Arthur Mensch"],related:["mistral"],wikidata:["Q123758735"]},
  {slug:"alexandr-wang",name:"Alexandr Wang",group:"leaders",aliases:["Alexandr Wang"],wikidata:["Q112629173"]},
  {slug:"aravind-srinivas",name:"Aravind Srinivas",group:"leaders",aliases:["Aravind Srinivas"],wikidata:["Q120492201"]},
  {slug:"lisa-su",name:"Lisa Su",group:"leaders",aliases:["Lisa Su"],wikidata:["Q18207172"]},
  {slug:"geoffrey-hinton",name:"Geoffrey Hinton",group:"leaders",aliases:["Geoffrey Hinton","Geoff Hinton"],wikidata:["Q92894"]},
  {slug:"yann-lecun",name:"Yann LeCun",group:"leaders",aliases:["Yann LeCun","LeCun"],wikidata:["Q3571662"]},
  {slug:"yoshua-bengio",name:"Yoshua Bengio",group:"leaders",aliases:["Yoshua Bengio","Bengio"],wikidata:["Q3572699"]},
  {slug:"fei-fei-li",name:"Fei-Fei Li",group:"leaders",aliases:["Fei-Fei Li"],wikidata:["Q18686107"]},
  // Companies
  {slug:"spacex",name:"SpaceX",group:"companies",aliases:["SpaceX","Starlink","Starship"],related:["elon-musk"],wikidata:["Q193701"]},
  {slug:"tesla",name:"Tesla",group:"companies",aliases:["Tesla"],exclude:["Nikola Tesla"],related:["elon-musk","optimus","tesla-fsd"],wikidata:["Q478214"]},
  {slug:"xai",name:"xAI",group:"companies",aliases:["xAI"],related:["elon-musk","grok"],wikidata:["Q120599684"]},
  {slug:"terafab",name:"Terafab",group:"companies",wikidata:["Q138816797"],description:"planned chip factory being developed by SpaceX and Tesla",aliases:["Terafab","TeraFab","TERAFAB"],caseInsensitive:["tera fab"],related:["spacex","tesla","elon-musk"],
    context:{text:"SpaceX and Tesla's chip factory in Grimes County, Texas: a vertically integrated fab whose first phase is more than $16.8 billion.",source:"https://gov.texas.gov/news/post/governor-abbott-announces-spacex-expansion-in-grimes-county",publisher:"Office of the Texas Governor",published:"2026-08-06"}},
  {slug:"meta",name:"Meta",group:"companies",aliases:["Meta","Facebook","Instagram","WhatsApp"],exclude:["Meta description","meta-analysis"],related:["mark-zuckerberg","llama"],wikidata:["Q380"]},
  {slug:"google",name:"Google",group:"companies",aliases:["Google","Alphabet","DeepMind","YouTube","Project Astra"],related:["sundar-pichai","gemini","waymo","demis-hassabis"],wikidata:["Q95"]},
  {slug:"microsoft",name:"Microsoft",group:"companies",aliases:["Microsoft","Copilot","Azure"],related:["satya-nadella","openai","mustafa-suleyman"],wikidata:["Q2283"]},
  {slug:"amazon",name:"Amazon",group:"companies",aliases:["Amazon","AWS","Alexa"],exclude:["Amazon rainforest","the Amazon basin","Amazon River"],related:["jeff-bezos"],wikidata:["Q3884"]},
  {slug:"blue-origin",name:"Blue Origin",group:"companies",aliases:["Blue Origin","New Glenn"],related:["jeff-bezos"],wikidata:["Q885836"]},
  {slug:"project-prometheus",profileWikidata:"Q136910520",name:"Project Prometheus",group:"physical",aliases:["Project Prometheus"],related:["jeff-bezos","blue-origin"],
    context:{text:"AI for engineering and manufacturing of computers, cars and spacecraft; Jeff Bezos is co-CEO with Vik Bajaj.",source:"https://fortune.com/2025/11/17/jeff-bezos-project-prometheus-co-ceo-ai-startup-6-2-billion",publisher:"Fortune",published:"2025-11-17"}},
  {slug:"apple",name:"Apple",group:"companies",aliases:["Apple","iPhone","Siri"],exclude:["apple orchard","Big Apple"],wikidata:["Q312"]},
  {slug:"nvidia",name:"Nvidia",group:"companies",aliases:["Nvidia","NVIDIA"],related:["jensen-huang"],wikidata:["Q182477"]},
  {slug:"openai",name:"OpenAI",group:"companies",aliases:["OpenAI"],related:["sam-altman","chatgpt","greg-brockman"],wikidata:["Q21708200"]},
  {slug:"anthropic",name:"Anthropic",group:"companies",aliases:["Anthropic"],related:["dario-amodei","claude","daniela-amodei"],wikidata:["Q116758847"]},
  {slug:"deepseek-co",name:"DeepSeek",group:"companies",aliases:["DeepSeek"],related:["deepseek","liang-wenfeng"],wikidata:["Q131577453"]},
  {slug:"alibaba",name:"Alibaba",group:"companies",aliases:["Alibaba"],related:["qwen"],wikidata:["Q1359568"]},
  {slug:"moonshot",name:"Moonshot AI",group:"companies",aliases:["Moonshot AI"],related:["kimi"],wikidata:["Q130270266"]},
  // Added from the industry scout's first run (2026-12-26): named across many publishers on several days.
  {slug:"bytedance",name:"ByteDance",group:"companies",aliases:["ByteDance","Bytedance","TikTok","Doubao","Seedance","Seedream"],wikidata:["Q55606242"]},
  {slug:"tencent",name:"Tencent",group:"companies",aliases:["Tencent","WeChat","Hunyuan"],wikidata:["Q860580"]},
  {slug:"oracle",name:"Oracle",group:"companies",aliases:["Oracle"],exclude:["Oracle of Omaha","Oracle Red Bull","Oracle Park"],wikidata:["Q19900"]},
  {slug:"cloudflare",name:"Cloudflare",group:"companies",aliases:["Cloudflare"],wikidata:["Q4778915"]},
  {slug:"character-ai",name:"Character.AI",group:"companies",aliases:["Character\\.AI","Character\\.ai","Character AI"],wikidata:["Q115517493"]},
  // Models
  {slug:"grok",name:"Grok",group:"models",aliases:["Grok"],related:["xai"],wikidata:["Q123361035","Q120599684"]},
  {slug:"claude",name:"Claude",group:"models",aliases:["Claude"],exclude:["Claude Monet","Claude Debussy","Van Damme"],related:["anthropic"],wikidata:["Q118876059","Q116758847"]},
  {slug:"chatgpt",name:"ChatGPT and GPT",group:"models",aliases:["ChatGPT","GPT-\\d(?:\\.\\d)?o?","Sora","Codex","GPT[- ]Image","DALL[-·]E"],related:["openai"],wikidata:["Q115564437"]},
  {slug:"gemini",name:"Gemini and Project Astra",group:"models",aliases:["Gemini","Project Astra","Veo","Genie 3","Nano Banana","Imagen \\d","Lyria"],exclude:["Gemini exchange","Gemini Trust","Winklevoss"],related:["google"],wikidata:["Q116698014","Q123688361"]},
  {slug:"llama",name:"Llama",group:"models",aliases:["Llama \\d","Llama model","Llama models"],related:["meta"],wikidata:["Q116894231","Q380"]},
  // No Wikidata item yet, so no profile or logo: a monogram and a sourced line instead of Meta's own entry.
  {slug:"muse",name:"Muse",group:"models",aliases:["Muse","Muses"],exclude:["Muse Charm","Muse Glimmer","Muse Air"],related:["meta"],
    context:{text:"Meta's personal AI agent. Its Muse Network lets a person's Muse coordinate with the Muses of family, friends and colleagues.",source:"https://www.theverge.com/tech/1060822/meta-muse-agent-network-shared-spaces",publisher:"The Verge",published:"2026-12-22"}},
  {slug:"deepseek",name:"DeepSeek models",group:"models",aliases:["DeepSeek-[RV]\\d","DeepSeek R\\d","DeepSeek V\\d"],related:["deepseek-co"],wikidata:["Q131914874","Q131577453"]},
  {slug:"qwen",name:"Qwen",group:"models",aliases:["Qwen"],related:["alibaba"],wikidata:["Q130234299","Q1359568"]},
  {slug:"kimi",name:"Kimi",group:"models",aliases:["Kimi"],related:["moonshot"],wikidata:["Q130270266"]},
  {slug:"mistral",name:"Mistral",group:"models",aliases:["Mistral AI","Mistral","Le Chat"],exclude:["mistral wind"],related:["arthur-mensch"],wikidata:["Q119718658"]},
  // Image, video and music models. Spellings are kept specific where the bare word is common ("Runway", "Flux").
  {slug:"midjourney",name:"Midjourney",group:"models",aliases:["Midjourney"],wikidata:["Q113070628","Q116956702"]},
  {slug:"runway",name:"Runway",group:"models",aliases:["RunwayML","Runway ML","Runway AI","Runway Gen-\\d","Runway's Gen-\\d","Runway Aleph"],wikidata:["Q123367593"]},
  {slug:"kling",name:"Kling",group:"models",aliases:["Kling"],wikidata:["Q133141218"]},
  {slug:"stability-ai",name:"Stability AI",group:"models",aliases:["Stability AI","Stable Diffusion"],wikidata:["Q123592234"]},
  {slug:"black-forest-labs",name:"Black Forest Labs (Flux)",group:"models",aliases:["Black Forest Labs","FLUX\\.\\d","Flux Kontext","Flux Pro"],wikidata:["Q128801641"]},
  {slug:"suno",name:"Suno",group:"models",aliases:["Suno"],wikidata:["Q124313865"]},
  {slug:"udio",name:"Udio",group:"models",aliases:["Udio"],wikidata:["Q125475915"]},
  {slug:"elevenlabs",name:"ElevenLabs",group:"models",aliases:["ElevenLabs","Eleven Labs"],wikidata:["Q116798355"]},
  {slug:"adobe-firefly",name:"Adobe Firefly",group:"models",aliases:["Adobe Firefly","Firefly Image \\d","Firefly Video","Adobe's Firefly"],related:["midjourney","black-forest-labs"],wikidata:["Q120487902"]},
  // Crypto
  {slug:"bitcoin",name:"Bitcoin",group:"crypto",aliases:["BTC"],caseInsensitive:["bitcoin"],wikidata:["Q131723"]},
  {slug:"ethereum",name:"Ethereum",group:"crypto",aliases:["ETH"],caseInsensitive:["ethereum","ether"],wikidata:["Q16783523"]},
  {slug:"stablecoins",profileWikidata:"Q55582088",name:"Stablecoins",group:"crypto",aliases:["USDC","USDT","Tether","GENIUS Act","PYUSD","PayPal USD","RLUSD","Ripple USD","USDe"],caseInsensitive:["stablecoins?"],related:["tether","usdc","pyusd","rlusd","usde"]},
  // Single stablecoins, so a tracker can follow one or a few instead of every stablecoin story. Each also counts
  // toward Stablecoins above. Names only: no Wikidata ids until each is checked, so their pages show a monogram.
  {slug:"tether",name:"Tether (USDT)",group:"crypto",parent:"stablecoins",aliases:["Tether","USDT"],description:"US dollar stablecoin from Tether",related:["stablecoins"]},
  {slug:"usdc",name:"USDC (Circle)",group:"crypto",parent:"stablecoins",aliases:["USDC","Circle Internet(?: Group)?"],description:"US dollar stablecoin from Circle",related:["stablecoins"]},
  {slug:"pyusd",name:"PayPal USD (PYUSD)",group:"crypto",parent:"stablecoins",aliases:["PYUSD","PayPal USD"],description:"PayPal's US dollar stablecoin",related:["stablecoins"]},
  {slug:"rlusd",name:"Ripple USD (RLUSD)",group:"crypto",parent:"stablecoins",aliases:["RLUSD","Ripple USD"],description:"Ripple's US dollar stablecoin",related:["stablecoins"]},
  {slug:"usde",name:"Ethena USDe",group:"crypto",parent:"stablecoins",aliases:["USDe","Ethena USDe"],description:"Ethena's synthetic dollar",related:["stablecoins"]},
  {slug:"coinbase",name:"Coinbase",group:"crypto",aliases:["Coinbase","x402"],wikidata:["Q16972754"]},
  // Physical AI
  {slug:"optimus",name:"Tesla Optimus",group:"physical",aliases:["Optimus"],exclude:["Optimus Prime"],related:["tesla"],wikidata:["Q108167797","Q478214"]},
  {slug:"tesla-fsd",profileWikidata:"Q27150149",name:"Tesla FSD and robotaxi",group:"physical",aliases:["FSD","Cybercab"],caseInsensitive:["full self-driving","tesla robotaxi"],related:["tesla"],wikidata:["Q478214"]},
  {slug:"waymo",name:"Waymo",group:"physical",aliases:["Waymo"],related:["google"],wikidata:["Q15330"]},
  {slug:"figure",name:"Figure",group:"physical",aliases:["Figure AI","Figure 0\\d"],wikidata:["Q124989007"]},
  // 1X Technologies (formerly Halodi Robotics), maker of the NEO home humanoid (https://www.1x.tech/neo). "NEO" and "1X"
  // alone would match unrelated stories, so only the company name or the robot's named versions count.
  {slug:"1x",profileWikidata:"Q63790046",name:"1X",group:"physical",aliases:["1X Technologies","Halodi Robotics","1X(?:'s)? NEO","1X(?:'s)? (?:home )?(?:robots?|humanoids?)","NEO (?:Gamma|Beta)","NEO (?:home )?(?:robots?|humanoids?)"],related:["humanoids"],wikidata:["Q63790046"]},
  {slug:"boston-dynamics",profileWikidata:"Q2298325",name:"Boston Dynamics",group:"physical",aliases:["Boston Dynamics","Atlas robot"],wikidata:["Q57334737"]},
  {slug:"unitree",name:"Unitree",group:"physical",aliases:["Unitree"],wikidata:["Q106369174"]},
  {slug:"humanoids",profileWikidata:"Q584529",name:"Humanoid robots",group:"physical",aliases:[],caseInsensitive:["humanoids?","humanoid robots?"]},
  // Displays that draw images in 3D space: holographic, light-field and volumetric. "Looking Glass" alone would match the
  // phrase, so only the company's full name counts.
  {slug:"holographic-displays",profileWikidata:"Q3557228",name:"Holographic displays",group:"physical",aliases:["Looking Glass Factory","Light Field Lab","Proto Hologram"],caseInsensitive:["holographic displays?","holograms?","holographic","light[- ]field displays?","volumetric displays?"],exclude:["holographic foil","hologram sticker"],wikidata:["Q3557228"],galleryCategories:["Volumetric display","Holograms","Holography"]},
  // Energy: the power behind AI. The Kardashev scale rates a civilization by the power it uses; its page is /kardashev.
  {slug:"kardashev-scale",profileWikidata:"Q647332",name:"Kardashev scale",group:"energy",page:{href:"/kardashev",label:"Humanity's rating →"},aliases:["Kardashev"],caseInsensitive:["kardashev scale","type (?:I|1|one) civili[sz]ation","type (?:II|2|two) civili[sz]ation","dyson spheres?","dyson swarms?"],related:["oklo","helion","commonwealth-fusion"],wikidata:["Q647332"]},
  {slug:"oklo",name:"Oklo",group:"energy",aliases:["Oklo"],exclude:["Oklo reactor","Oklo natural","natural reactor"],related:["kardashev-scale"],wikidata:["Q110706493"]},
  {slug:"helion",name:"Helion",group:"energy",aliases:["Helion Energy","Helion(?:'s)? (?:fusion|Polaris|power plant)"],related:["microsoft","kardashev-scale"],wikidata:["Q18125525"]},
  {slug:"commonwealth-fusion",name:"Commonwealth Fusion Systems",group:"energy",aliases:["Commonwealth Fusion(?: Systems)?","CFS fusion"],related:["google","kardashev-scale"],wikidata:["Q55316454"]},
  {slug:"terrapower",name:"TerraPower",group:"energy",aliases:["TerraPower"],related:["kardashev-scale"],wikidata:["Q4050859"]},
  {slug:"nuscale",name:"NuScale",group:"energy",aliases:["NuScale(?: Power)?"],related:["kardashev-scale"],wikidata:["Q7067710"]},
  {slug:"kairos-power",name:"Kairos Power",group:"energy",aliases:["Kairos Power"],related:["google","kardashev-scale"],wikidata:["Q119857284"]},
  {slug:"fervo",name:"Fervo Energy",group:"energy",aliases:["Fervo Energy","Fervo"],related:["google","kardashev-scale"],wikidata:["Q125447441"]},
];

const escapeFree=(pattern:string)=>pattern.replace(/ /g,"\\s+");
const compiled=ENTITIES.map((entity)=>{
  const parts=[
    ...(entity.aliases.length?[new RegExp(`(?<![\\w])(?:${entity.aliases.map(escapeFree).join("|")})(?![\\w])`,"u")]:[]),
    ...(entity.caseInsensitive?.length?[new RegExp(`(?<![\\w])(?:${entity.caseInsensitive.map(escapeFree).join("|")})(?![\\w])`,"iu")]:[]),
  ];
  const exclude=entity.exclude?.length?new RegExp(entity.exclude.map(escapeFree).join("|"),"iu"):null;
  return {entity,parts,exclude};
});

/** Slugs of every entity a text names, in definition order. */
export function matchEntities(...texts:(string|null|undefined)[]):string[]{
  const text=texts.filter(Boolean).join(" \n ");
  if(!text)return [];
  return compiled.filter(({parts,exclude})=>{
    if(!parts.some((pattern)=>pattern.test(text)))return false;
    if(!exclude)return true;
    // An excluded phrase only cancels the match when no other alias occurrence survives without it.
    const stripped=text.replace(new RegExp(exclude.source,"giu")," ");
    return parts.some((pattern)=>pattern.test(stripped));
  }).map(({entity})=>entity.slug);
}

/** ILIKE patterns that match at least every headline the entity's aliases match (a database pre-filter;
 *  matchEntities makes the final call). Optional characters ("stablecoins?") are dropped, which only widens it. */
export function entityLikePatterns(entity:EntityDefinition):string[]{
  const loose=(pattern:string)=>pattern.replace(/.\?/g,"").replace(/[\\^$*+()[\]{}|]/g,"").replace(/[%_]/g,(c)=>`\\${c}`).trim();
  return [...new Set([...entity.aliases,...(entity.caseInsensitive??[])].map(loose).filter((p)=>p.length>=2).map((p)=>`%${p}%`))];
}

export function entityBySlug(slug:string):EntityDefinition|undefined{ return ENTITIES.find((entity)=>entity.slug===slug); }

export interface TrackedStory{id:string;url:string;title:string;sourceName:string;publishedAt:string}
export interface EntityActivity{entity:EntityDefinition;count:number;stories:TrackedStory[]}

/** Counts and latest stories per entity. Stories are de-duplicated by normalized title. */
export function trackEntities(stories:readonly (TrackedStory&{summary?:string|null})[],perEntity=4):EntityActivity[]{
  const seen=new Set<string>();
  const unique=[...stories].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).filter((story)=>{
    const key=story.title.toLowerCase().replace(/\s+-\s+[^-]+$/,"").replace(/[^a-z0-9]+/g," ").trim();
    if(seen.has(key))return false;
    seen.add(key);return true;
  });
  const buckets=new Map<string,TrackedStory[]>(ENTITIES.map((entity)=>[entity.slug,[]]));
  for(const story of unique)for(const slug of matchEntities(story.title,story.summary))buckets.get(slug)!.push(story);
  return ENTITIES.map((entity)=>{const list=buckets.get(entity.slug)!;return {entity,count:list.length,stories:list.slice(0,perEntity).map(({id,url,title,sourceName,publishedAt})=>({id,url,title,sourceName,publishedAt}))};});
}

/** The most-mentioned entities, most stories first (ties keep definition order), leaving out any with none. */
/** Mentions per group, in the fixed group order, for the share ring on the tracker page and home tile. */
export function groupMentionTotals(activity:readonly EntityActivity[]):{key:EntityGroup;title:string;total:number}[]{
  return ENTITY_GROUPS.map((group)=>({key:group.key,title:group.title,total:activity.filter((item)=>item.entity.group===group.key).reduce((sum,item)=>sum+item.count,0)}));
}

export function topEntities(activity:readonly EntityActivity[],limit=5):EntityActivity[]{
  return activity.map((item,index)=>({item,index})).filter(({item})=>item.count>0)
    .sort((a,b)=>b.item.count-a.item.count||a.index-b.index).slice(0,limit).map(({item})=>item);
}
