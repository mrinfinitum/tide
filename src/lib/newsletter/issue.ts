// What one weekly issue holds, chosen from the site's own data by fixed rules. Pure: callers pass in the records,
// stories, signals and index readings, and nothing is written, guessed or filled in here. A part with nothing in it
// stays empty, and the email says so.
import {createHash} from "node:crypto";
import {z} from "zod";

export const ISSUE_DAYS=7;
/** An approved issue this many days past its week is out of date and is no longer sent. */
export const ISSUE_MAX_AGE_DAYS=10;
export const SUBJECT_MAX=150;
export const INTRO_MAX=4000;
export const NOTE_MAX=400;
const STORY_CANDIDATES=10,STORIES_TICKED=6,STORIES_PER_PUBLISHER=2,STORIES_PER_TOPIC=2,LISTED=5,EXCERPT_CHARS=220;

const reading=z.object({asOf:z.string(),score:z.number(),level:z.string()});
export const issueContentSchema=z.object({
  version:z.literal(1),
  from:z.string(),to:z.string(),
  index:z.object({start:reading.nullable(),end:reading}).nullable(),
  records:z.array(z.object({id:z.string(),title:z.string(),occurredAt:z.string(),change:z.enum(["new","updated"]),sources:z.number()})),
  recordsTotal:z.number(),
  stories:z.array(z.object({id:z.string(),headline:z.string(),publisher:z.string(),publishedAt:z.string(),url:z.string(),excerpt:z.string().nullable(),severity:z.number(),
    /** How many publishers carried the same news that week, including this one. */
    publishers:z.number(),
    /** Whether the story goes out, and the owner's own line on why it matters. */
    include:z.boolean(),note:z.string().max(NOTE_MAX)})),
  signals:z.array(z.object({key:z.string(),title:z.string(),publisher:z.string(),uri:z.string(),shows:z.string(),claims:z.array(z.string())})),
  signalsTotal:z.number(),
});
export type IssueContent=z.infer<typeof issueContentSchema>;
export type IssueStory=IssueContent["stories"][number];

export interface RecordInput{id:string;title:string;occurredAt:string;version:number;recordedAt:string;sources:number;scenario:boolean}
export interface StoryInput{id:string;headline:string;publisher:string;publishedAt:string;url:string;excerpt:string|null;severity:number;
  /** The story's main news category, or null when it has none. */
  topic:string|null}
/** Every headline of the week, including ones found through an aggregator: used only to count who reported what. */
export interface CoverageInput{headline:string;publisher:string}
export interface SignalInput{key:string;title:string;publisher:string;uri:string;shows:string;retrievedAt:string}
export interface ForecastInput{claim:string;signals:readonly string[]}
export interface ReadingInput{asOf:string;score:number|null;level:string}

const COMMON=new Set(["about","after","again","against","amid","been","before","could","first","from","have","into","more","over","says","than","that","their","they","this","what","when","will","with","would","your"]);
/** A headline's telling words, with plural and possessive endings dropped so "cyberattacks" meets "cyberattack". */
const words=(headline:string)=>new Set(headline.toLowerCase().normalize("NFKD").replace(/['’]s\b/g,"").replace(/[^a-z0-9 ]+/g," ").split(/\s+/).filter((w)=>w.length>3&&!COMMON.has(w)).map((w)=>w.replace(/([^s])s$/,"$1")));

function sameWords(x:ReadonlySet<string>,y:ReadonlySet<string>):boolean{
  const [small,large]=x.size<=y.size?[x,y]:[y,x];
  if(small.size<3)return false;
  let shared=0;
  for(const word of small)if(large.has(word))shared++;
  return shared>=3&&shared/small.size>=.4;
}
/** Whether two headlines report the same news: three telling words in common, and at least 40% of the shorter one's. */
export const sameStory=(a:string,b:string):boolean=>sameWords(words(a),words(b));

/** Posts that bundle many items ("In Other News", "and 17 More Stories", a market wrap) rather than report one. */
const ROUNDUP=/\b(in other news|more stories|stock market today|week in review|weekly (recap|roundup)|round-?up|live updates|newsletter|top stories|things to know)\b/i;
export const isRoundup=(headline:string):boolean=>ROUNDUP.test(headline);

/**
 * Most widely reported first (how many publishers carried the same news this week), then highest risk, then newest.
 * One entry per piece of news, and at most two per publisher and two per category, so one busy subject can't fill it.
 */
export function pickStories(stories:readonly StoryInput[],coverage:readonly CoverageInput[]=[]):IssueStory[]{
  const week=coverage.map((c)=>({publisher:c.publisher.toLowerCase(),words:words(c.headline)}));
  const ranked=stories.filter((s)=>/^https:\/\//.test(s.url)&&!isRoundup(s.headline)).map((story)=>{
    const own=words(story.headline);
    return {story,own,publishers:new Set([story.publisher.toLowerCase(),...week.filter((c)=>sameWords(own,c.words)).map((c)=>c.publisher)]).size};
  }).sort((a,b)=>b.publishers-a.publishers||b.story.severity-a.story.severity||b.story.publishedAt.localeCompare(a.story.publishedAt)||a.story.id.localeCompare(b.story.id));
  const chosen:typeof ranked=[];
  for(const candidate of ranked){
    if(chosen.length>=STORY_CANDIDATES)break;
    const {publisher,topic}=candidate.story;
    if(chosen.filter((c)=>c.story.publisher===publisher).length>=STORIES_PER_PUBLISHER)continue;
    if(topic&&chosen.filter((c)=>c.story.topic===topic).length>=STORIES_PER_TOPIC)continue;
    if(chosen.some((c)=>sameWords(c.own,candidate.own)))continue;
    chosen.push(candidate);
  }
  return chosen.map(({story:{id,headline,publisher,publishedAt,url,excerpt,severity},publishers},i)=>({id,headline,publisher,publishedAt,url,severity,publishers,excerpt:clip(excerpt),include:i<STORIES_TICKED,note:""}));
}

/** Cuts at a word, with an ellipsis. Null stays null. */
export function clip(text:string|null,max=EXCERPT_CHARS):string|null{
  // Feeds end their summaries with "[...]" or "The post ... appeared first on ...": neither says anything.
  const clean=text?.replace(/\s+/g," ").replace(/\s*The post .{1,300} appeared first on .*$/i,"").replace(/\s*\[(\.{3}|…)\]\s*$/,"").trim();
  if(!clean)return null;
  if(clean.length<=max)return clean;
  const cut=clean.slice(0,max);
  return `${cut.slice(0,Math.max(cut.lastIndexOf(" "),1)).replace(/[\s,;:.]+$/,"")}…`;
}

export function buildIssue(input:{to:Date;records:readonly RecordInput[];stories:readonly StoryInput[];coverage?:readonly CoverageInput[];signals:readonly SignalInput[];forecasts:readonly ForecastInput[];readings:readonly ReadingInput[]}):IssueContent{
  const to=input.to.getTime(),from=to-ISSUE_DAYS*86_400_000;
  const inWeek=(iso:string)=>{const t=Date.parse(iso);return t>=from&&t<to;};
  const records=input.records.filter((r)=>!r.scenario&&inWeek(r.recordedAt))
    .sort((a,b)=>Number(a.version>1)-Number(b.version>1)||b.occurredAt.localeCompare(a.occurredAt)||a.id.localeCompare(b.id));
  const signals=input.signals.filter((s)=>inWeek(s.retrievedAt)).sort((a,b)=>b.retrievedAt.localeCompare(a.retrievedAt)||a.key.localeCompare(b.key));
  const readings=input.readings.flatMap((r)=>r.score!==null&&inWeek(r.asOf)?[{asOf:r.asOf,score:r.score,level:r.level}]:[]).sort((a,b)=>a.asOf.localeCompare(b.asOf));
  const end=readings.at(-1);
  return {
    version:1,from:new Date(from).toISOString(),to:input.to.toISOString(),
    index:end?{start:readings.length>1?readings[0]:null,end}:null,
    records:records.slice(0,LISTED).map((r)=>({id:r.id,title:r.title,occurredAt:r.occurredAt,change:r.version>1?"updated" as const:"new" as const,sources:r.sources})),
    recordsTotal:records.length,
    stories:pickStories(input.stories.filter((s)=>inWeek(s.publishedAt)),input.coverage),
    signals:signals.slice(0,LISTED).map(({key,title,publisher,uri,shows})=>({key,title,publisher,uri,shows,claims:input.forecasts.filter((f)=>f.signals.includes(key)).map((f)=>f.claim).slice(0,2)})),
    signalsTotal:signals.length,
  };
}

/** The issue's fingerprint: what the owner approves, and what is checked again before anything is sent. */
export function issueHash(issue:{subject:string;intro:string;content:string}):string{
  return createHash("sha256").update(JSON.stringify([issue.subject,issue.intro,issue.content])).digest("hex");
}

export function parseIssueContent(text:string):IssueContent|null{
  try{const parsed=issueContentSchema.safeParse(JSON.parse(text));return parsed.success?parsed.data:null;}catch{return null;}
}

/** The owner's edits from the review form: which stories go out, and a line on why each matters. */
export function applyIssueEdits(content:IssueContent,form:FormData):IssueContent{
  const text=(name:string)=>{const v=form.get(name);return typeof v==="string"?v:"";};
  return {...content,stories:content.stories.map((s)=>({...s,include:form.get(`include-${s.id}`)==="on",note:text(`note-${s.id}`).replace(/\s+/g," ").trim().slice(0,NOTE_MAX)}))};
}

const CENTRAL="America/Chicago";
/** The issue's own date, YYYY-MM-DD, in US Central time. */
export const issueDate=(at:Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:CENTRAL,year:"numeric",month:"2-digit",day:"2-digit"}).format(at);
export const longDate=(iso:string)=>new Intl.DateTimeFormat("en-US",{timeZone:CENTRAL,month:"long",day:"numeric",year:"numeric"}).format(new Date(iso));
export const shortDate=(iso:string)=>new Intl.DateTimeFormat("en-US",{timeZone:CENTRAL,month:"short",day:"numeric"}).format(new Date(iso));
/** Drafts are made on Fridays, US Central. */
export const isDraftDay=(at:Date)=>new Intl.DateTimeFormat("en-US",{timeZone:CENTRAL,weekday:"short"}).format(at)==="Fri";
