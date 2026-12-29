import {ENTITIES} from "@/lib/frontier/entities";
import {ENTITY_SEARCH_MAX_ITEMS,ENTITY_SEARCH_WINDOW,ENTITY_SEARCHES} from "./entity-searches";
import type {SourceKind} from "./taxonomy";

export interface NewsSourceDefinition {
  slug:string;
  name:string;
  kind:SourceKind;
  format:"xml"|"gdelt"|"armageddon-html";
  url:string;
  /** General-interest feeds must mention AI before a story is stored for classification. */
  requiresAiMention:boolean;
  maxItems:number;
  /** false: stored for the tracker and news pages but never classified or counted in the Threat index (feeds added
   *  for coverage of a field, such as image, video and music models, not for threat signals). */
  scored?:false;
  /** A search that finds nothing on a quiet day has not failed: an empty result is not reported as a source error. */
  emptyIsNormal?:true;
}

const googleNews=(query:string)=>`https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;

export const NEWS_SOURCES:readonly NewsSourceDefinition[]=[
  // Tech & AI press
  {slug:"ars-technica-ai",name:"Ars Technica",kind:"press",format:"xml",url:"https://arstechnica.com/ai/feed/",requiresAiMention:false,maxItems:50},
  {slug:"the-verge-ai",name:"The Verge",kind:"press",format:"xml",url:"https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",requiresAiMention:false,maxItems:50},
  {slug:"wired-ai",name:"Wired",kind:"press",format:"xml",url:"https://www.wired.com/feed/tag/ai/latest/rss",requiresAiMention:false,maxItems:50},
  {slug:"mit-tech-review-ai",name:"MIT Technology Review",kind:"press",format:"xml",url:"https://www.technologyreview.com/topic/artificial-intelligence/feed",requiresAiMention:false,maxItems:50},
  {slug:"techcrunch-ai",name:"TechCrunch",kind:"press",format:"xml",url:"https://techcrunch.com/category/artificial-intelligence/feed/",requiresAiMention:false,maxItems:50},
  {slug:"guardian-ai",name:"The Guardian",kind:"press",format:"xml",url:"https://www.theguardian.com/technology/artificialintelligenceai/rss",requiresAiMention:false,maxItems:50},
  {slug:"404-media",name:"404 Media",kind:"press",format:"xml",url:"https://www.404media.co/rss/",requiresAiMention:true,maxItems:50},
  {slug:"bbc-technology",name:"BBC Technology",kind:"press",format:"xml",url:"https://feeds.bbci.co.uk/news/technology/rss.xml",requiresAiMention:true,maxItems:50},
  {slug:"npr-technology",name:"NPR Technology",kind:"press",format:"xml",url:"https://feeds.npr.org/1019/rss.xml",requiresAiMention:true,maxItems:50},
  {slug:"artnews-ai",name:"ARTnews",kind:"press",format:"xml",url:"https://www.artnews.com/t/artificial-intelligence/feed/",requiresAiMention:false,maxItems:50},
  {slug:"hacker-news-ai",name:"Hacker News",kind:"press",format:"xml",url:"https://hnrss.org/newest?q=AI&points=100",requiresAiMention:true,maxItems:50},
  // Publishers whose feeds attach a photo to each story, added so the news desk can show real pictures. General
  // feeds keep only stories that mention AI; the AI-only feeds keep everything.
  {slug:"semafor",name:"Semafor",kind:"press",format:"xml",url:"https://www.semafor.com/rss.xml",requiresAiMention:true,maxItems:60},
  {slug:"axios",name:"Axios",kind:"press",format:"xml",url:"https://api.axios.com/feed/",requiresAiMention:true,maxItems:60},
  {slug:"the-register",name:"The Register",kind:"press",format:"xml",url:"https://www.theregister.com/headlines.atom",requiresAiMention:true,maxItems:50},
  {slug:"the-decoder",name:"The Decoder",kind:"press",format:"xml",url:"https://the-decoder.com/feed/",requiresAiMention:false,maxItems:30},
  {slug:"siliconangle-ai",name:"SiliconANGLE",kind:"press",format:"xml",url:"https://siliconangle.com/category/ai/feed/",requiresAiMention:false,maxItems:40},
  {slug:"ieee-spectrum-ai",name:"IEEE Spectrum",kind:"press",format:"xml",url:"https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss",requiresAiMention:false,maxItems:40},
  {slug:"zdnet-ai",name:"ZDNET",kind:"press",format:"xml",url:"https://www.zdnet.com/topic/artificial-intelligence/rss.xml",requiresAiMention:false,maxItems:40},
  {slug:"rest-of-world",name:"Rest of World",kind:"press",format:"xml",url:"https://restofworld.org/feed/latest",requiresAiMention:true,maxItems:30},
  {slug:"futurism",name:"Futurism",kind:"press",format:"xml",url:"https://futurism.com/feed",requiresAiMention:true,maxItems:60},
  {slug:"fast-company-tech",name:"Fast Company",kind:"press",format:"xml",url:"https://www.fastcompany.com/technology/rss",requiresAiMention:true,maxItems:30},
  {slug:"engadget",name:"Engadget",kind:"press",format:"xml",url:"https://www.engadget.com/rss.xml",requiresAiMention:true,maxItems:30},
  {slug:"cnet-news",name:"CNET",kind:"press",format:"xml",url:"https://www.cnet.com/rss/news/",requiresAiMention:true,maxItems:30},
  {slug:"new-scientist-tech",name:"New Scientist",kind:"press",format:"xml",url:"https://www.newscientist.com/subject/technology/feed/",requiresAiMention:true,maxItems:20},
  // More publishers that attach a photo to each story, chosen from those that most often appear behind Google News
  // links (which carry no picture and hide the article address). Checked 2026-12-27: each feed was current and gave
  // a picture with every AI story. CNBC's feed has no pictures, but its links go straight to the article, so the
  // daily article-image job reads the article's own picture.
  {slug:"business-insider",name:"Business Insider",kind:"press",format:"xml",url:"https://feeds.businessinsider.com/custom/all",requiresAiMention:true,maxItems:40},
  {slug:"mashable-tech",name:"Mashable",kind:"press",format:"xml",url:"https://mashable.com/feeds/rss/tech",requiresAiMention:true,maxItems:60},
  {slug:"economic-times-tech",name:"The Economic Times",kind:"press",format:"xml",url:"https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms",requiresAiMention:true,maxItems:50},
  {slug:"livemint-ai",name:"Mint",kind:"press",format:"xml",url:"https://www.livemint.com/rss/AI",requiresAiMention:false,maxItems:40},
  {slug:"scmp-tech",name:"South China Morning Post",kind:"press",format:"xml",url:"https://www.scmp.com/rss/36/feed",requiresAiMention:true,maxItems:50},
  {slug:"techradar",name:"TechRadar",kind:"press",format:"xml",url:"https://www.techradar.com/feeds/articletype/news",requiresAiMention:true,maxItems:50},
  {slug:"cnbc-tech",name:"CNBC",kind:"press",format:"xml",url:"https://www.cnbc.com/id/19854910/device/rss/rss.html",requiresAiMention:true,maxItems:30},
  {slug:"benzinga",name:"Benzinga",kind:"press",format:"xml",url:"https://www.benzinga.com/feed",requiresAiMention:true,maxItems:30},
  {slug:"decrypt",name:"Decrypt",kind:"press",format:"xml",url:"https://decrypt.co/feed",requiresAiMention:true,maxItems:40},
  {slug:"the-defiant",name:"The Defiant",kind:"press",format:"xml",url:"https://thedefiant.io/feed",requiresAiMention:true,maxItems:60},
  // Newspapers and political and business desks whose feeds carry a summary with each story, added so more stories
  // arrive with the publisher's own summary instead of only a headline (Google News links carry neither a summary nor
  // the article address). Checked 2026-12-27: each feed was current, gave a summary with almost every story and
  // carried AI stories that week. General feeds keep only stories that mention AI.
  {slug:"nyt-technology",name:"The New York Times",kind:"press",format:"xml",url:"https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml",requiresAiMention:true,maxItems:30},
  {slug:"washington-post-tech",name:"The Washington Post",kind:"press",format:"xml",url:"https://feeds.washingtonpost.com/rss/business/technology",requiresAiMention:true,maxItems:20},
  {slug:"bloomberg-technology",name:"Bloomberg",kind:"press",format:"xml",url:"https://feeds.bloomberg.com/technology/news.rss",requiresAiMention:true,maxItems:20},
  {slug:"fortune",name:"Fortune",kind:"press",format:"xml",url:"https://fortune.com/feed/fortune-feeds/?id=3230629",requiresAiMention:true,maxItems:20},
  {slug:"latimes-business",name:"Los Angeles Times",kind:"press",format:"xml",url:"https://www.latimes.com/business/rss2.0.xml",requiresAiMention:true,maxItems:40},
  {slug:"politico-technology",name:"Politico",kind:"press",format:"xml",url:"https://rss.politico.com/technology.xml",requiresAiMention:true,maxItems:30},
  {slug:"the-hill-technology",name:"The Hill",kind:"press",format:"xml",url:"https://thehill.com/policy/technology/feed/",requiresAiMention:true,maxItems:20},
  {slug:"atlantic-technology",name:"The Atlantic",kind:"press",format:"xml",url:"https://www.theatlantic.com/feed/channel/technology/",requiresAiMention:true,maxItems:20},
  {slug:"globe-and-mail-tech",name:"The Globe and Mail",kind:"press",format:"xml",url:"https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/business/technology/",requiresAiMention:true,maxItems:30},
  // Outlets that most often sat behind headline-only Google News links on the news desk, or that cover the same
  // stories with their own photos. Checked 2026-12-28: each feed was current, gave a photo and a summary with every
  // story and carried AI stories that week. General feeds keep only stories that mention AI.
  {slug:"pymnts-ai",name:"PYMNTS",kind:"press",format:"xml",url:"https://www.pymnts.com/category/artificial-intelligence-2/feed/",requiresAiMention:false,maxItems:20},
  {slug:"india-today-tech",name:"India Today",kind:"press",format:"xml",url:"https://www.indiatoday.in/rss/1206688",requiresAiMention:true,maxItems:30},
  {slug:"the-hindu-tech",name:"The Hindu",kind:"press",format:"xml",url:"https://www.thehindu.com/sci-tech/technology/feeder/default.rss",requiresAiMention:true,maxItems:60},
  {slug:"abc-news-tech",name:"ABC News",kind:"press",format:"xml",url:"https://abcnews.go.com/abcnews/technologyheadlines",requiresAiMention:true,maxItems:30},
  {slug:"toms-hardware",name:"Tom's Hardware",kind:"press",format:"xml",url:"https://www.tomshardware.com/feeds/all",requiresAiMention:true,maxItems:50},
  {slug:"digital-trends",name:"Digital Trends",kind:"press",format:"xml",url:"https://www.digitaltrends.com/feed/",requiresAiMention:true,maxItems:30},
  {slug:"the-next-web",name:"The Next Web",kind:"press",format:"xml",url:"https://thenextweb.com/feed",requiresAiMention:true,maxItems:20},
  // Security publishers' own feeds: most news desk stories are security stories that otherwise arrive only as
  // headline-only Google News links. Checked 2026-12-28: each feed was current and carried AI stories that week. The
  // Hacker News, Dark Reading, CSO Online, Wired and The Verge send a photo with each story; the rest link straight
  // to the article, whose own preview photo the news-images job reads.
  {slug:"the-hacker-news",name:"The Hacker News",kind:"press",format:"xml",url:"https://feeds.feedburner.com/TheHackersNews",requiresAiMention:true,maxItems:30},
  {slug:"dark-reading",name:"Dark Reading",kind:"press",format:"xml",url:"https://www.darkreading.com/rss.xml",requiresAiMention:true,maxItems:30},
  {slug:"cso-online",name:"CSO Online",kind:"press",format:"xml",url:"https://www.csoonline.com/feed/",requiresAiMention:true,maxItems:20},
  {slug:"wired-security",name:"Wired",kind:"press",format:"xml",url:"https://www.wired.com/feed/category/security/latest/rss",requiresAiMention:true,maxItems:20},
  {slug:"the-verge-policy",name:"The Verge",kind:"press",format:"xml",url:"https://www.theverge.com/rss/policy/index.xml",requiresAiMention:true,maxItems:20},
  {slug:"techcrunch-security",name:"TechCrunch",kind:"press",format:"xml",url:"https://techcrunch.com/category/security/feed/",requiresAiMention:true,maxItems:20},
  {slug:"bleepingcomputer",name:"BleepingComputer",kind:"press",format:"xml",url:"https://www.bleepingcomputer.com/feed/",requiresAiMention:true,maxItems:20},
  {slug:"the-record",name:"The Record",kind:"press",format:"xml",url:"https://therecord.media/feed",requiresAiMention:true,maxItems:20},
  {slug:"securityweek",name:"SecurityWeek",kind:"press",format:"xml",url:"https://www.securityweek.com/feed/",requiresAiMention:true,maxItems:20},
  {slug:"cyberscoop",name:"CyberScoop",kind:"press",format:"xml",url:"https://cyberscoop.com/feed/",requiresAiMention:true,maxItems:20},
  {slug:"help-net-security",name:"Help Net Security",kind:"press",format:"xml",url:"https://www.helpnetsecurity.com/feed/",requiresAiMention:true,maxItems:20},
  {slug:"infosecurity-magazine",name:"Infosecurity Magazine",kind:"press",format:"xml",url:"https://www.infosecurity-magazine.com/rss/news/",requiresAiMention:true,maxItems:40},
  // Policy, jobs and the arts from the publishers' own feeds, so those News desk sections get full stories (photo and
  // summary) rather than Google News headlines alone. Checked 2026-12-28: each feed was current and carried AI stories.
  // Policy: Nextgov and FedScoop cover US government use and rules of AI; EFF covers civil liberties and surveillance.
  {slug:"nextgov",name:"Nextgov/FCW",kind:"press",format:"xml",url:"https://www.nextgov.com/rss/all/",requiresAiMention:true,maxItems:30},
  {slug:"fedscoop",name:"FedScoop",kind:"press",format:"xml",url:"https://fedscoop.com/feed/",requiresAiMention:true,maxItems:20},
  {slug:"eff-updates",name:"EFF",kind:"press",format:"xml",url:"https://www.eff.org/rss/updates.xml",requiresAiMention:true,maxItems:30},
  // Jobs and work: HR Dive and CIO Dive cover hiring, layoffs and how employers adopt AI.
  {slug:"hr-dive",name:"HR Dive",kind:"press",format:"xml",url:"https://www.hrdive.com/feeds/news/",requiresAiMention:true,maxItems:20},
  {slug:"cio-dive",name:"CIO Dive",kind:"press",format:"xml",url:"https://www.ciodive.com/feeds/news/",requiresAiMention:true,maxItems:20},
  // The arts: film and TV, visual art, music and books.
  {slug:"hollywood-reporter-ai",name:"The Hollywood Reporter",kind:"press",format:"xml",url:"https://www.hollywoodreporter.com/t/artificial-intelligence/feed/",requiresAiMention:false,maxItems:20},
  {slug:"deadline-ai",name:"Deadline",kind:"press",format:"xml",url:"https://deadline.com/tag/artificial-intelligence/feed/",requiresAiMention:false,maxItems:20},
  {slug:"the-art-newspaper",name:"The Art Newspaper",kind:"press",format:"xml",url:"https://www.theartnewspaper.com/rss.xml",requiresAiMention:true,maxItems:60},
  {slug:"music-business-worldwide",name:"Music Business Worldwide",kind:"press",format:"xml",url:"https://www.musicbusinessworldwide.com/feed/",requiresAiMention:true,maxItems:20},
  {slug:"publishers-weekly",name:"Publishers Weekly",kind:"press",format:"xml",url:"https://www.publishersweekly.com/pw/feeds/recent/index.xml",requiresAiMention:true,maxItems:60},
  // arXiv API: "Thank you to arXiv for use of its open access interoperability." Research is mostly forecasts and evaluations, so the tagger scores most papers as warnings or speculation.
  {slug:"arxiv-ai-safety",name:"arXiv · AI safety research",kind:"press",format:"xml",url:"https://export.arxiv.org/api/query?search_query=abs:%22AI%20safety%22%20OR%20abs:%22AI%20governance%22%20OR%20abs:%22AI%20control%22&sortBy=submittedDate&sortOrder=descending&max_results=50",requiresAiMention:false,maxItems:50},
  // Breaking & global aggregators
  {slug:"google-news-ai-jobs",name:"Google News · AI & jobs",kind:"breaking",format:"xml",url:googleNews("AI (layoffs OR jobs OR workers OR automation) when:1d"),requiresAiMention:true,maxItems:75},
  {slug:"google-news-ai-arts",name:"Google News · AI & the arts",kind:"breaking",format:"xml",url:googleNews("AI (artists OR musicians OR actors OR Hollywood OR copyright OR authors) when:2d"),requiresAiMention:true,maxItems:75},
  {slug:"google-news-big-tech",name:"Google News · Big tech AI",kind:"breaking",format:"xml",url:googleNews("(OpenAI OR Google OR Microsoft OR Meta OR Amazon OR Apple OR Nvidia OR Anthropic OR xAI) AI when:1d"),requiresAiMention:true,maxItems:75},
  {slug:"google-news-ai-surveillance",name:"Google News · Surveillance & deepfakes",kind:"breaking",format:"xml",url:googleNews("AI (surveillance OR \"facial recognition\" OR deepfake OR tracking OR privacy) when:2d"),requiresAiMention:true,maxItems:75},
  {slug:"google-news-ai-security",name:"Google News · AI security & safety",kind:"breaking",format:"xml",url:googleNews("AI (cyberattack OR hackers OR \"AI safety\" OR \"AI agent\" OR outage) when:2d"),requiresAiMention:true,maxItems:75},
  {slug:"google-news-ai-safety-control",name:"Google News · AI safety & control",kind:"breaking",format:"xml",url:googleNews("\"AI safety\" OR \"AI control\" OR \"AI governance\" when:1d"),requiresAiMention:true,maxItems:75},
  {slug:"gdelt-ai",name:"GDELT global news",kind:"breaking",format:"gdelt",url:"https://api.gdeltproject.org/api/v2/doc/doc?query=%28%22artificial%20intelligence%22%20OR%20%22AI%20model%22%20OR%20deepfake%29%20sourcelang%3Aenglish&mode=artlist&format=json&maxrecords=150&timespan=1d&sort=datedesc",requiresAiMention:true,maxItems:150},
  // Tracker feeds: big tech, models, crypto and physical AI. Stories that do not involve AI are stored for
  // the tracker but tagged not relevant, so they never move the Threat Index.
  {slug:"google-news-tech-leaders",name:"Google News · Tech leaders",kind:"breaking",format:"xml",url:googleNews("(\"Elon Musk\" OR SpaceX OR Tesla OR xAI OR \"Jeff Bezos\" OR \"Blue Origin\" OR \"Project Prometheus\" OR Zuckerberg OR Meta OR Apple OR Amazon) when:1d"),requiresAiMention:false,maxItems:75},
  {slug:"google-news-ai-models",name:"Google News · AI models",kind:"breaking",format:"xml",url:googleNews("(Grok OR Claude OR ChatGPT OR Gemini OR \"Project Astra\" OR Llama OR DeepSeek OR Qwen OR Kimi OR Mistral) model when:1d"),requiresAiMention:false,maxItems:75},
  {slug:"google-news-chinese-ai",name:"Google News · Chinese AI",kind:"breaking",format:"xml",url:googleNews("(DeepSeek OR Qwen OR Alibaba OR \"Moonshot AI\" OR Kimi OR Baidu OR ByteDance) AI when:2d"),requiresAiMention:true,maxItems:50},
  {slug:"google-news-crypto",name:"Google News · Crypto & stablecoins",kind:"breaking",format:"xml",url:googleNews("(Bitcoin OR Ethereum OR stablecoin OR Coinbase OR \"GENIUS Act\" OR x402) when:1d"),requiresAiMention:false,maxItems:60},
  // Stablecoin desk: rules, issuers and payments. Shown on /economy/stablecoins through the "stablecoins" tracker entity.
  {slug:"google-news-stablecoins",name:"Google News · Stablecoins",kind:"breaking",format:"xml",url:googleNews("(stablecoin OR USDC OR USDT OR Tether OR \"GENIUS Act\" OR \"payment stablecoin\" OR MiCA OR x402) when:1d"),requiresAiMention:false,maxItems:60},
  {slug:"google-news-physical-ai",name:"Google News · Robotics & physical AI",kind:"breaking",format:"xml",url:googleNews("(humanoid OR robotaxi OR \"Tesla Optimus\" OR Waymo OR \"Figure AI\" OR \"Boston Dynamics\" OR Unitree OR \"Full Self-Driving\") when:2d"),requiresAiMention:false,maxItems:60},
  // Armageddon Clock's "Control Briefing" is a curated page with no feed. Each card links to the original publisher, which is stored as the story URL.
  {slug:"armageddon-clock",name:"Armageddon Clock",kind:"breaking",format:"armageddon-html",url:"https://armageddonclock.ai/articles",requiresAiMention:true,maxItems:30},
  // Incidents & official
  {slug:"ai-incident-database",name:"AI Incident Database",kind:"incident",format:"xml",url:"https://incidentdatabase.ai/rss.xml",requiresAiMention:false,maxItems:50},
  {slug:"cisa-advisories",name:"CISA",kind:"official",format:"xml",url:"https://www.cisa.gov/cybersecurity-advisories/all.xml",requiresAiMention:true,maxItems:50},
  {slug:"nist-news",name:"NIST",kind:"official",format:"xml",url:"https://www.nist.gov/news-events/news/rss.xml",requiresAiMention:true,maxItems:50},
  // Company announcements (self-reported, lower weight)
  {slug:"openai-news",name:"OpenAI",kind:"company",format:"xml",url:"https://openai.com/news/rss.xml",requiresAiMention:false,maxItems:25},
  {slug:"google-ai-blog",name:"Google AI",kind:"company",format:"xml",url:"https://blog.google/innovation-and-ai/technology/ai/rss/",requiresAiMention:false,maxItems:25},
  {slug:"microsoft-ai",name:"Microsoft AI",kind:"company",format:"xml",url:"https://news.microsoft.com/source/topics/ai/feed/",requiresAiMention:false,maxItems:25},
  {slug:"nvidia-blog",name:"NVIDIA",kind:"company",format:"xml",url:"https://blogs.nvidia.com/feed/",requiresAiMention:true,maxItems:25},
  // Image, video and music models: coverage for the tracker only (scored:false keeps them out of the Threat index).
  {slug:"variety-ai",name:"Variety",kind:"press",format:"xml",url:"https://variety.com/t/artificial-intelligence/feed/",requiresAiMention:false,maxItems:30,scored:false},
  {slug:"billboard-ai",name:"Billboard",kind:"press",format:"xml",url:"https://www.billboard.com/t/artificial-intelligence/feed/",requiresAiMention:false,maxItems:30,scored:false},
  {slug:"google-news-media-models",name:"Google News · Image, video & music models",kind:"breaking",format:"xml",url:googleNews("(Midjourney OR \"Runway AI\" OR \"Runway Gen\" OR \"Kling AI\" OR Suno OR Udio OR ElevenLabs OR \"Stable Diffusion\" OR \"Black Forest Labs\" OR \"OpenAI Sora\" OR \"Google Veo\" OR \"Nano Banana\" OR Lyria OR Seedance OR \"Grok Imagine\") when:2d"),requiresAiMention:true,maxItems:60,scored:false},
  // Holographic, light-field and volumetric displays: tracker coverage only (scored:false). "Hologram" is paired with
  // display, screen or technology, which keeps out most ID-card security features and holiday attractions.
  {slug:"google-news-holographic",name:"Google News · Holographic displays",kind:"breaking",format:"xml",url:googleNews("(hologram OR holographic) (display OR screen OR technology) when:3d"),requiresAiMention:false,maxItems:30,scored:false},
  // Terafab, SpaceX and Tesla's chip factory: its own small feed so Tracker coverage is not crowded out of Tech leaders.
  {slug:"google-news-terafab",name:"Google News · Terafab",kind:"breaking",format:"xml",url:googleNews("Terafab when:3d"),requiresAiMention:false,maxItems:20,scored:false},
  // Energy: the power behind AI and future tech, for the Energy page only (scored:false). EIA's "Today in Energy" is
  // the official source; the two searches cover AI power demand and the generation technologies being contracted for it.
  {slug:"eia-today-in-energy",name:"EIA · Today in Energy",kind:"official",format:"xml",url:"https://www.eia.gov/rss/todayinenergy.xml",requiresAiMention:false,maxItems:20,scored:false},
  {slug:"google-news-ai-power",name:"Google News · AI power demand",kind:"breaking",format:"xml",url:googleNews("(\"data center\" OR \"data centre\" OR AI OR hyperscaler) (electricity OR \"power grid\" OR gigawatt OR \"power demand\" OR utility OR \"power purchase agreement\") when:2d"),requiresAiMention:false,maxItems:50,scored:false},
  {slug:"google-news-energy-tech",name:"Google News · Nuclear, fusion & grid",kind:"breaking",format:"xml",url:googleNews("(\"small modular reactor\" OR \"nuclear power\" OR \"fusion energy\" OR geothermal OR \"battery storage\" OR \"grid transformer\" OR uranium) when:3d"),requiresAiMention:false,maxItems:40,scored:false},
  // One search per Tracker entity (entity-searches.ts), after every topic feed so a story both find keeps its topic
  // feed (the first source to list a story keeps it). Stored for the Tracker and News pages, never scored.
  ...ENTITIES.flatMap((entity):NewsSourceDefinition[]=>{
    const search=ENTITY_SEARCHES[entity.slug];
    if(!search)return [];
    return [{slug:`entity-${entity.slug}`,name:`Google News · ${entity.name}`,kind:"breaking",format:"xml",url:googleNews(`${search.query} ${ENTITY_SEARCH_WINDOW}`),requiresAiMention:search.aiOnly===true,maxItems:ENTITY_SEARCH_MAX_ITEMS,scored:false,emptyIsNormal:true}];
  }),
];

/** Feeds kept out of classification and the Threat index (see scored). */
export const UNSCORED_SOURCE_SLUGS:readonly string[]=NEWS_SOURCES.filter((source)=>source.scored===false).map((source)=>source.slug);
export const SCORED_SOURCES=NEWS_SOURCES.filter((source)=>source.scored!==false);
