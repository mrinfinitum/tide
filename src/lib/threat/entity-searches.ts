// One Google News search per Tracker entity, run with the daily news job, so each company, person, model and program
// gets its own news and a smaller name is not crowded out of the shared topic searches by the biggest ones.
// The stories are stored for the Tracker and News pages only (scored: false): they are never classified and never
// counted in the Threat index, which stays built from the topic feeds. A story reaches an entity's Tracker page only
// if its headline or summary names the entity (entities.ts), so a loose search result is still filtered there.

/** A search for one entity. aiOnly: the company makes much non-AI news, so keep only stories that mention AI. */
export interface EntitySearch{query:string;aiOnly?:true}

/** Queries are written by hand: a bare name is often ambiguous (Gemini the star sign, Muse the band, Apple the fruit). */
export const ENTITY_SEARCHES:Readonly<Record<string,EntitySearch>>={
  "elon-musk":{query:"\"Elon Musk\""},
  "jeff-bezos":{query:"\"Jeff Bezos\""},
  "mark-zuckerberg":{query:"\"Mark Zuckerberg\""},
  "sam-altman":{query:"\"Sam Altman\""},
  "sundar-pichai":{query:"\"Sundar Pichai\""},
  "dario-amodei":{query:"\"Dario Amodei\""},
  "jensen-huang":{query:"\"Jensen Huang\""},
  "satya-nadella":{query:"\"Satya Nadella\""},
  spacex:{query:"SpaceX OR Starlink OR Starship"},
  tesla:{query:"Tesla"},
  xai:{query:"xAI"},
  meta:{query:"Meta AI",aiOnly:true},
  google:{query:"Google AI",aiOnly:true},
  microsoft:{query:"Microsoft AI",aiOnly:true},
  amazon:{query:"Amazon AI",aiOnly:true},
  "blue-origin":{query:"\"Blue Origin\""},
  "project-prometheus":{query:"\"Project Prometheus\" Bezos"},
  apple:{query:"Apple AI",aiOnly:true},
  nvidia:{query:"Nvidia"},
  openai:{query:"OpenAI"},
  anthropic:{query:"Anthropic"},
  "deepseek-co":{query:"DeepSeek"},
  alibaba:{query:"Alibaba AI",aiOnly:true},
  moonshot:{query:"\"Moonshot AI\""},
  bytedance:{query:"ByteDance AI",aiOnly:true},
  tencent:{query:"Tencent AI",aiOnly:true},
  oracle:{query:"Oracle AI",aiOnly:true},
  cloudflare:{query:"Cloudflare"},
  "character-ai":{query:"\"Character.AI\""},
  grok:{query:"Grok xAI"},
  claude:{query:"Claude Anthropic"},
  chatgpt:{query:"ChatGPT OR \"OpenAI GPT\""},
  gemini:{query:"\"Google Gemini\" OR \"Gemini AI\""},
  llama:{query:"\"Meta Llama\" OR \"Llama model\""},
  muse:{query:"\"Meta Muse\" agent"},
  qwen:{query:"Qwen"},
  kimi:{query:"Kimi \"Moonshot AI\""},
  mistral:{query:"\"Mistral AI\""},
  midjourney:{query:"Midjourney"},
  runway:{query:"Runway AI video",aiOnly:true},
  kling:{query:"\"Kling AI\""},
  "stability-ai":{query:"\"Stability AI\""},
  "black-forest-labs":{query:"\"Black Forest Labs\""},
  suno:{query:"Suno AI"},
  udio:{query:"Udio"},
  elevenlabs:{query:"ElevenLabs"},
  "adobe-firefly":{query:"\"Adobe Firefly\""},
  bitcoin:{query:"Bitcoin"},
  ethereum:{query:"Ethereum"},
  coinbase:{query:"Coinbase"},
  optimus:{query:"\"Tesla Optimus\" OR \"Optimus robot\""},
  "tesla-fsd":{query:"Tesla (\"Full Self-Driving\" OR FSD OR robotaxi OR Cybercab)"},
  waymo:{query:"Waymo"},
  figure:{query:"\"Figure AI\" OR \"Figure 03\""},
  "1x":{query:"1X NEO humanoid"},
  "boston-dynamics":{query:"\"Boston Dynamics\""},
  unitree:{query:"Unitree"},
  humanoids:{query:"\"humanoid robot\" OR \"humanoid robots\""},
  "kardashev-scale":{query:"Kardashev"},
  oklo:{query:"Oklo"},
  helion:{query:"\"Helion Energy\" OR \"Helion fusion\""},
  "commonwealth-fusion":{query:"\"Commonwealth Fusion Systems\""},
  terrapower:{query:"TerraPower"},
  nuscale:{query:"NuScale"},
  "kairos-power":{query:"\"Kairos Power\""},
  fervo:{query:"\"Fervo Energy\""},
};

/** Entities with no search of their own, because a topic feed already searches for exactly them. */
export const ENTITIES_SEARCHED_BY_TOPIC_FEEDS:Readonly<Record<string,string>>={
  terafab:"google-news-terafab",
  stablecoins:"google-news-stablecoins",
  "holographic-displays":"google-news-holographic",
  deepseek:"entity-deepseek-co",
};

/** Two days, so a missed or late daily run loses nothing; stories already stored are skipped by their address. */
export const ENTITY_SEARCH_WINDOW="when:2d";
export const ENTITY_SEARCH_MAX_ITEMS=15;
