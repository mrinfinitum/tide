// The industry scout: reads a week of stored headlines and proposes (never adds) two kinds of thing.
//   1. Names the tracker does not follow yet, which several different publishers named on more than one day.
//   2. Publishers that keep reaching us only through Google News, worth adding as direct feeds.
// Pure functions over headlines; no model calls. Every proposal keeps the stories that triggered it, and a
// person decides whether it is added (to entities.ts or threat/sources.ts) or dismissed.

import {ENTITY_GROUPS,matchEntities,type EntityGroup} from "./entities";
import {splitHeadline} from "@/lib/headline";

export interface ScoutStory{id:string;url:string;title:string;sourceName:string;publishedAt:string}
export interface ScoutEvidence{title:string;publisher:string;url:string;publishedAt:string}
export interface NameCandidate{name:string;stories:number;publishers:number;days:number;group:EntityGroup;groupWhy:string;
  /** A tracked entity named in most of the same headlines: the name may belong to it as an alias. */
  alongside:{slug:string;share:number}|null;evidence:ScoutEvidence[]}
export interface FeedCandidate{publisher:string;stories:number;days:number;trackedShare:number;evidence:ScoutEvidence[]}

export const NAME_RULES={minStories:3,minPublishers:3,minDays:3,limit:15};
export const FEED_RULES={minStories:6,minDays:3,limit:10};

// Words that start with a capital letter but are not trackable names: headline words, roles, places, public
// bodies and politicians. Anything else that slips through is dismissed by a person, and stays dismissed.
const STOP=new Set(`ai a.i. ai's agi llm llms gpu gpus api apis ceo ceos cto cfo coo founder founders chief exec executive president chair chairman billionaire
us u.s. usa uk u.k. eu e.u. un uae america american americans europe european asia asian africa african china chinese india indian japan japanese korea korean
south north east west new york london paris berlin tokyo beijing shanghai shenzhen hong kong taiwan taiwanese singapore dubai canada canadian australia australian
germany german france french britain british dutch swiss danish norwegian finnish belgian austrian greek portuguese polish czech hungarian emirati qatari nordic scandinavian latin hollywood bollywood russia russian ukraine ukrainian israel israeli iran saudi arabia brazil mexico italy spain netherlands ireland sweden
switzerland poland turkey vietnam indonesia malaysia thailand philippines pakistan nigeria kenya egypt california texas florida washington virginia ohio michigan
arizona nevada oregon georgia carolina massachusetts illinois pennsylvania jersey colorado utah tennessee silicon valley bay area wall street
congress senate house white pentagon supreme court federal government state department ministry parliament commission council police army navy military
ftc sec fcc fda doj fbi cia nsa nasa nist irs ofac cftc fed treasury nato who imf wto opec
trump biden harris obama vance musk's xi jinping putin modi starmer macron sunak newsom
jan feb mar apr jun jul aug sep sept oct nov dec mon tue wed thu fri sat sun monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december
christmas xmas holiday holidays thanksgiving new year year week today tonight
breaking scoop exclusive opinion analysis review watch live update updates report reports video podcast explainer interview q&a faq guide
inc corp co ltd llc plc group holdings the`.split(/\s+/));

const NAME_TOKEN=/^(?:[A-Z][\p{L}\p{N}'’.&-]*|[a-z]+[A-Z][\p{L}\p{N}-]*|\p{Lu}{2,}[\p{N}-]*)$/u;
const clean=(token:string)=>token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,"").replace(/['’]s$/u,"");
const dayOf=(iso:string)=>iso.slice(0,10);

/** Words seen lowercase anywhere in the week's headlines: in a Title Case headline those are ordinary words. */
export function lowercaseVocabulary(headlines:readonly string[]):Set<string>{
  const seen=new Set<string>();
  for(const headline of headlines)for(const raw of headline.split(/\s+/)){const token=clean(raw);if(token&&token===token.toLowerCase()&&/\p{L}/u.test(token))seen.add(token);}
  return seen;
}

/** Name-like phrases in one headline: runs of capitalized or mixed-case words (up to four), split at ordinary
 *  words, stop words and punctuation that ends a clause. */
export function namePhrases(headline:string,lowercase:ReadonlySet<string>):string[]{
  const phrases:string[]=[];
  let run:string[]=[];
  const flush=()=>{if(run.length&&run.length<=4)phrases.push(run.join(" "));run=[];};
  for(const raw of headline.split(/\s+/)){
    const token=clean(raw);
    const lower=token.toLowerCase();
    // Hyphenated words built on ordinary words ("AI-powered", "Self-Driving") are descriptions, not names.
    const describes=token.includes("-")&&token.split("-").slice(1).every((part)=>lowercase.has(part.toLowerCase())||STOP.has(part.toLowerCase()));
    const nameLike=token.length>=2&&NAME_TOKEN.test(token)&&!STOP.has(lower)&&!STOP.has(lower.replace(/\./g,""))&&!lowercase.has(lower)&&!/^\p{N}+$/u.test(token)&&!describes&&!/^ai-/i.test(token);
    if(nameLike)run.push(token);else flush();
    if(nameLike&&/[,:;!?)"“”]$|[.]$/u.test(raw)&&!/^\p{Lu}\.$/u.test(raw))flush();
  }
  flush();
  return phrases;
}

const CUES:[EntityGroup,RegExp,string][]=[
  ["leaders",/\b(ceo|founder|co-founder|chief executive|billionaire|chairman|president of)\b/i,"named beside a role such as CEO or founder"],
  ["models",/\b(model|models|llm|open[- ]weight|reasoning|benchmark|chatbot|parameters)\b/i,"named beside words such as model or chatbot"],
  ["physical",/\b(robot|robots|robotics|humanoid|autonomous|self-driving|robotaxi|drone|drones|factory|manufactur\w*)\b/i,"named beside words such as robot or autonomous"],
  ["crypto",/\b(crypto|stablecoins?|token|blockchain|bitcoin|ethereum|exchange|defi|wallet)\b/i,"named beside words such as crypto or stablecoin"],
];
/** A guess at the tracker group from words in the same headlines, for the reviewer to confirm. */
export function guessGroup(headlines:readonly string[]):{group:EntityGroup;why:string}{
  let best:{group:EntityGroup;why:string;hits:number}={group:"companies",why:"no role, model, robot or crypto words nearby",hits:0};
  for(const [group,cue,why] of CUES){const hits=headlines.filter((h)=>cue.test(h)).length;if(hits>best.hits&&hits*3>=headlines.length)best={group,why,hits};}
  return {group:best.group,why:best.why};
}

const evidenceOf=(story:ScoutStory,headline:string,publisher:string):ScoutEvidence=>({title:headline,publisher,url:story.url,publishedAt:story.publishedAt});

/** The key a name proposal is stored and dismissed under. */
export const nameKey=(name:string)=>name.toLowerCase();

export function scoutNames(stories:readonly ScoutStory[],rules=NAME_RULES,dismissed:ReadonlySet<string>=new Set()):NameCandidate[]{
  const split=stories.map((story)=>({story,...splitHeadline(story.title,story.sourceName)}));
  const lowercase=lowercaseVocabulary(split.map((s)=>s.headline));
  const found=new Map<string,{name:string;forms:Map<string,number>;stories:Map<string,{story:ScoutStory;headline:string;publisher:string}>}>();
  for(const item of split){
    for(const phrase of new Set(namePhrases(item.headline,lowercase))){
      const key=phrase.toLowerCase();
      const entry=found.get(key)??{name:phrase,forms:new Map(),stories:new Map()};
      entry.forms.set(phrase,(entry.forms.get(phrase)??0)+1);
      entry.stories.set(item.story.id,{story:item.story,headline:item.headline,publisher:item.publisher});
      found.set(key,entry);
    }
  }
  const candidates:NameCandidate[]=[];
  for(const entry of found.values()){
    const list=[...entry.stories.values()];
    const publishers=new Set(list.map((s)=>s.publisher.toLowerCase()));
    const days=new Set(list.map((s)=>dayOf(s.story.publishedAt)));
    if(list.length<rules.minStories||publishers.size<rules.minPublishers||days.size<rules.minDays)continue;
    const name=[...entry.forms.entries()].sort((a,b)=>b[1]-a[1])[0][0];
    if(dismissed.has(nameKey(name))||matchEntities(name).length)continue;
    const publisherNames=new Set(list.map((s)=>s.publisher.toLowerCase()));
    if(publisherNames.has(name.toLowerCase()))continue;
    const {group,why}=guessGroup(list.map((s)=>s.headline));
    const together=new Map<string,number>();
    for(const s of list)for(const slug of matchEntities(s.headline))together.set(slug,(together.get(slug)??0)+1);
    const [topSlug,topCount]=[...together.entries()].sort((a,b)=>b[1]-a[1])[0]??[null,0];
    const alongside=topSlug&&topCount/list.length>=0.6?{slug:topSlug,share:topCount/list.length}:null;
    const newestFirst=list.toSorted((a,b)=>b.story.publishedAt.localeCompare(a.story.publishedAt));
    const onePerPublisher=[...new Map(newestFirst.map((s)=>[s.publisher.toLowerCase(),s])).values()];
    candidates.push({name,stories:list.length,publishers:publishers.size,days:days.size,group,groupWhy:why,alongside,evidence:onePerPublisher.slice(0,5).map((s)=>evidenceOf(s.story,s.headline,s.publisher))});
  }
  // A shorter name mostly seen inside a longer candidate ("Huang" in "Jensen Huang") adds nothing.
  const kept=candidates.filter((c)=>!candidates.some((other)=>other!==c&&other.name.length>c.name.length&&new RegExp(`\\b${c.name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}\\b`,"i").test(other.name)&&other.stories*10>=c.stories*7));
  return kept.sort((a,b)=>b.publishers-a.publishers||b.days-a.days||b.stories-a.stories||a.name.localeCompare(b.name)).slice(0,rules.limit);
}

// Not useful as direct feeds: aggregators, social platforms, market data sites and press-release wires.
const NOT_FEEDS=/\b(yahoo|msn|google|apple news|flipboard|newsbreak|moomoo|investing\.com|tradingview|marketscreener|seeking alpha|stocktwits|youtube|facebook|instagram|linkedin|tiktok|reddit|x\.com|twitter|medium|substack|pr newswire|business wire|globenewswire|accesswire|einpresswire|newswire|openpr)\b/i;
const squash=(text:string)=>text.toLowerCase().replace(/^the\s+/,"").replace(/[^a-z0-9]+/g,"");
/** The key a feed proposal is stored and dismissed under. */
export const feedKey=squash;

export function scoutFeeds(stories:readonly ScoutStory[],knownFeeds:readonly string[],rules=FEED_RULES,dismissed:ReadonlySet<string>=new Set()):FeedCandidate[]{
  const known=knownFeeds.map(squash).filter(Boolean);
  const byPublisher=new Map<string,{publisher:string;items:{story:ScoutStory;headline:string}[]}>();
  for(const story of stories){
    const {headline,publisher,viaAggregator}=splitHeadline(story.title,story.sourceName);
    if(!viaAggregator||!publisher||NOT_FEEDS.test(publisher))continue;
    const key=squash(publisher);
    if(!key||dismissed.has(key)||known.some((k)=>k===key||(k.length>=5&&key.startsWith(k))||(key.length>=5&&k.startsWith(key))))continue;
    const entry=byPublisher.get(key)??{publisher,items:[]};
    entry.items.push({story,headline});
    byPublisher.set(key,entry);
  }
  const out:FeedCandidate[]=[];
  for(const {publisher,items} of byPublisher.values()){
    const unique=[...new Map(items.map((i)=>[i.headline.toLowerCase(),i])).values()];
    const days=new Set(unique.map((i)=>dayOf(i.story.publishedAt)));
    if(unique.length<rules.minStories||days.size<rules.minDays)continue;
    const tracked=unique.filter((i)=>matchEntities(i.headline).length).length;
    const newest=unique.toSorted((a,b)=>b.story.publishedAt.localeCompare(a.story.publishedAt));
    out.push({publisher,stories:unique.length,days:days.size,trackedShare:tracked/unique.length,evidence:newest.slice(0,4).map((i)=>evidenceOf(i.story,i.headline,publisher))});
  }
  return out.sort((a,b)=>b.days-a.days||b.stories-a.stories||a.publisher.localeCompare(b.publisher)).slice(0,rules.limit);
}

export const groupTitle=(group:EntityGroup)=>ENTITY_GROUPS.find((g)=>g.key===group)?.title??group;
