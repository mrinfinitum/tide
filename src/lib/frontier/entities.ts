// Free, deterministic entity tagging for the tracker: which companies, people, models, crypto assets
// and physical-AI programmes a story names. Pure functions over title and summary text; no model calls.

export const ENTITY_GROUPS=[
  {key:"leaders",title:"People",summary:"The founders and chief executives whose decisions move the field."},
  {key:"companies",title:"Big tech and labs",summary:"Platforms, labs and the companies building the compute underneath them."},
  {key:"models",title:"Models",summary:"Frontier and open-weight model families, US and Chinese."},
  {key:"crypto",title:"Crypto and payments",summary:"Networks, stablecoins and exchanges where money meets software agents."},
  {key:"physical",title:"Physical AI",summary:"Robots, robotaxis and space: AI leaving the screen."},
] as const;
export type EntityGroup=(typeof ENTITY_GROUPS)[number]["key"];

export interface EntityDefinition{
  slug:string;
  name:string;
  group:EntityGroup;
  /** Case-sensitive patterns unless flagged; each is wrapped in word boundaries. */
  aliases:readonly string[];
  caseInsensitive?:readonly string[];
  /** Phrases that cancel a match ("Amazon rainforest", "Optimus Prime"). */
  exclude?:readonly string[];
  /** Related entities, shown as context (e.g. companies a person runs). */
  related?:readonly string[];
  /** Sourced one-line context, for entities readers may not know. */
  context?:{text:string;source:string;publisher:string;published:string};
}

export const ENTITIES:readonly EntityDefinition[]=[
  // People
  {slug:"elon-musk",name:"Elon Musk",group:"leaders",aliases:["Elon Musk","Musk"],exclude:["musk ox","muskrat"],related:["spacex","tesla","xai","grok","optimus"]},
  {slug:"jeff-bezos",name:"Jeff Bezos",group:"leaders",aliases:["Jeff Bezos","Bezos"],related:["amazon","blue-origin","project-prometheus"]},
  {slug:"mark-zuckerberg",name:"Mark Zuckerberg",group:"leaders",aliases:["Mark Zuckerberg","Zuckerberg"],related:["meta","llama"]},
  {slug:"sam-altman",name:"Sam Altman",group:"leaders",aliases:["Sam Altman","Altman"],related:["openai","chatgpt"]},
  {slug:"sundar-pichai",name:"Sundar Pichai",group:"leaders",aliases:["Sundar Pichai","Pichai"],related:["google","gemini"]},
  {slug:"dario-amodei",name:"Dario Amodei",group:"leaders",aliases:["Dario Amodei","Amodei"],related:["anthropic","claude"]},
  {slug:"jensen-huang",name:"Jensen Huang",group:"leaders",aliases:["Jensen Huang"],related:["nvidia"]},
  {slug:"satya-nadella",name:"Satya Nadella",group:"leaders",aliases:["Satya Nadella","Nadella"],related:["microsoft"]},
  // Companies
  {slug:"spacex",name:"SpaceX",group:"companies",aliases:["SpaceX","Starlink","Starship"],related:["elon-musk"]},
  {slug:"tesla",name:"Tesla",group:"companies",aliases:["Tesla"],exclude:["Nikola Tesla"],related:["elon-musk","optimus","tesla-fsd"]},
  {slug:"xai",name:"xAI",group:"companies",aliases:["xAI"],related:["elon-musk","grok"]},
  {slug:"meta",name:"Meta",group:"companies",aliases:["Meta","Facebook","Instagram","WhatsApp"],exclude:["Meta description","meta-analysis"],related:["mark-zuckerberg","llama"]},
  {slug:"google",name:"Google",group:"companies",aliases:["Google","Alphabet","DeepMind","YouTube","Project Astra"],related:["sundar-pichai","gemini","waymo"]},
  {slug:"microsoft",name:"Microsoft",group:"companies",aliases:["Microsoft","Copilot","Azure"],related:["satya-nadella","openai"]},
  {slug:"amazon",name:"Amazon",group:"companies",aliases:["Amazon","AWS","Alexa"],exclude:["Amazon rainforest","the Amazon basin","Amazon River"],related:["jeff-bezos"]},
  {slug:"blue-origin",name:"Blue Origin",group:"companies",aliases:["Blue Origin","New Glenn"],related:["jeff-bezos"]},
  {slug:"project-prometheus",name:"Project Prometheus",group:"companies",aliases:["Project Prometheus"],related:["jeff-bezos","blue-origin"],
    context:{text:"AI for engineering and manufacturing of computers, cars and spacecraft; Jeff Bezos is co-CEO with Vik Bajaj.",source:"https://fortune.com/2025/11/17/jeff-bezos-project-prometheus-co-ceo-ai-startup-6-2-billion",publisher:"Fortune",published:"2025-11-17"}},
  {slug:"apple",name:"Apple",group:"companies",aliases:["Apple","iPhone","Siri"],exclude:["apple orchard","Big Apple"]},
  {slug:"nvidia",name:"Nvidia",group:"companies",aliases:["Nvidia","NVIDIA"],related:["jensen-huang"]},
  {slug:"openai",name:"OpenAI",group:"companies",aliases:["OpenAI"],related:["sam-altman","chatgpt"]},
  {slug:"anthropic",name:"Anthropic",group:"companies",aliases:["Anthropic"],related:["dario-amodei","claude"]},
  {slug:"deepseek-co",name:"DeepSeek",group:"companies",aliases:["DeepSeek"],related:["deepseek"]},
  {slug:"alibaba",name:"Alibaba",group:"companies",aliases:["Alibaba"],related:["qwen"]},
  {slug:"moonshot",name:"Moonshot AI",group:"companies",aliases:["Moonshot AI"],related:["kimi"]},
  // Models
  {slug:"grok",name:"Grok",group:"models",aliases:["Grok"],related:["xai"]},
  {slug:"claude",name:"Claude",group:"models",aliases:["Claude"],exclude:["Claude Monet","Claude Debussy","Van Damme"],related:["anthropic"]},
  {slug:"chatgpt",name:"ChatGPT and GPT",group:"models",aliases:["ChatGPT","GPT-\\d(?:\\.\\d)?o?","Sora","Codex"],related:["openai"]},
  {slug:"gemini",name:"Gemini and Project Astra",group:"models",aliases:["Gemini","Project Astra","Veo","Genie 3"],exclude:["Gemini exchange","Gemini Trust","Winklevoss"],related:["google"]},
  {slug:"llama",name:"Llama",group:"models",aliases:["Llama \\d","Llama model","Llama models"],related:["meta"]},
  {slug:"deepseek",name:"DeepSeek models",group:"models",aliases:["DeepSeek-[RV]\\d","DeepSeek R\\d","DeepSeek V\\d"],related:["deepseek-co"]},
  {slug:"qwen",name:"Qwen",group:"models",aliases:["Qwen"],related:["alibaba"]},
  {slug:"kimi",name:"Kimi",group:"models",aliases:["Kimi"],related:["moonshot"]},
  {slug:"mistral",name:"Mistral",group:"models",aliases:["Mistral AI","Mistral","Le Chat"],exclude:["mistral wind"]},
  // Crypto
  {slug:"bitcoin",name:"Bitcoin",group:"crypto",aliases:["BTC"],caseInsensitive:["bitcoin"]},
  {slug:"ethereum",name:"Ethereum",group:"crypto",aliases:["ETH"],caseInsensitive:["ethereum","ether"]},
  {slug:"stablecoins",name:"Stablecoins",group:"crypto",aliases:["USDC","USDT","Tether","GENIUS Act"],caseInsensitive:["stablecoins?"]},
  {slug:"coinbase",name:"Coinbase",group:"crypto",aliases:["Coinbase","x402"]},
  // Physical AI
  {slug:"optimus",name:"Tesla Optimus",group:"physical",aliases:["Optimus"],exclude:["Optimus Prime"],related:["tesla"]},
  {slug:"tesla-fsd",name:"Tesla FSD and robotaxi",group:"physical",aliases:["FSD","Cybercab"],caseInsensitive:["full self-driving","tesla robotaxi"],related:["tesla"]},
  {slug:"waymo",name:"Waymo",group:"physical",aliases:["Waymo"],related:["google"]},
  {slug:"figure",name:"Figure",group:"physical",aliases:["Figure AI","Figure 0\\d"]},
  {slug:"boston-dynamics",name:"Boston Dynamics",group:"physical",aliases:["Boston Dynamics","Atlas robot"]},
  {slug:"unitree",name:"Unitree",group:"physical",aliases:["Unitree"]},
  {slug:"humanoids",name:"Humanoid robots",group:"physical",aliases:[],caseInsensitive:["humanoids?","humanoid robots?"]},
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

export function entityBySlug(slug:string):EntityDefinition|undefined{ return ENTITIES.find((entity)=>entity.slug===slug); }

export interface TrackedStory{id:string;url:string;title:string;sourceName:string;publishedAt:string}
export interface EntityActivity{entity:EntityDefinition;count:number;stories:TrackedStory[]}

/** Counts and latest stories per entity. Stories are de-duplicated by normalised title. */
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
export function topEntities(activity:readonly EntityActivity[],limit=5):EntityActivity[]{
  return activity.map((item,index)=>({item,index})).filter(({item})=>item.count>0)
    .sort((a,b)=>b.item.count-a.item.count||a.index-b.index).slice(0,limit).map(({item})=>item);
}
