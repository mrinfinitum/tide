// Drafted "In focus" stories: the shape Claude writes a draft in, the checks the code runs on it before anyone sees
// it, and the conversion to a Spotlight once an editor approves it. The model's draft is never trusted as written:
// every source must be a page the model actually opened during the run (checked against the fetch results the API
// returned, not the model's word), must pass the site's sourcing bar, and a "reported" claim that falls short is
// marked unverified or dropped. Pure: no network or database access here.

import type {BetaContentBlock} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import {z} from "zod";
import {citationHost,citationProblem} from "@/lib/sources/citations";
import {THREAT_CATEGORIES,type ThreatCategory} from "@/lib/threat/taxonomy";
import type {Spotlight,SpotlightClaim,SpotlightSource} from "./spotlight";

/** What the model returns for one story. Limits are enforced in checkDraft, not in the schema. */
export const draftSchema=z.object({
  publish:z.boolean().describe("False if the story is not significant, not about AI, or cannot meet the sourcing rules. Then leave the other fields short or empty."),
  skipReason:z.string().describe("When publish is false: one sentence on why. Otherwise empty."),
  title:z.string().describe("A plain, factual headline of at most 12 words. No clickbait, no question unless the story is a genuine open question."),
  lede:z.string().describe("Two or three short sentences: what happened and why it matters for AI. Plain English."),
  category:z.enum([...THREAT_CATEGORIES,"none"]).describe("The threat category it fits, or none."),
  topic:z.string().describe("When category is none: a short label of at most 4 words, such as 'Can machines think?'. Otherwise empty."),
  claims:z.array(z.object({
    text:z.string().describe("One short factual sentence or two. For an unverified claim, say in the text why it is unverified. Background claims start with 'Background:'."),
    status:z.enum(["reported","unverified"]),
    sources:z.array(z.object({
      name:z.string().describe("The publisher or document as readers know it, such as 'Reuters' or 'Nvidia press release'."),
      url:z.string().describe("The exact URL of a page you opened with the fetch tool during this research."),
      publishedAt:z.string().describe("The date the page itself gives as its publication date, as YYYY-MM-DD."),
      primary:z.boolean().describe("True only for the company, filing, court, government body, paper or on-record interview itself."),
    })),
  })).describe("4 to 7 claims, the most important first, background last."),
  coverageTerms:z.array(z.string()).describe("2 to 4 short phrases that headlines about this exact story contain, such as 'Nemotron' or 'frontier AI model'. Specific enough not to match other stories."),
  leftOut:z.string().describe("One sentence on what was left out and why (gossip, unsupported numbers, claims you could not read)."),
});
export type DraftOutput=z.infer<typeof draftSchema>;

/** A draft as stored for review: checked, with notes on everything the checks changed. */
export interface StoredDraft{
  slug:string;
  title:string;
  lede:string;
  category?:ThreatCategory;
  topic?:string;
  claims:SpotlightClaim[];
  coverageTerms:string[];
  leftOut:string;
  /** The first day of coverage, YYYY-MM-DD. */
  since:string;
  checkedAt:string;
  /** What the checks changed: dropped sources, downgraded or dropped claims. Shown to the editor. */
  notes:string[];
  /** The stored headlines that put the story up for drafting. */
  leads:{title:string;publisher:string;url:string;publishedAt:string}[];
}

export const DRAFT_RULES={maxClaims:8,minClaims:3,minReported:2,maxTerms:4,titleMax:140,ledeMax:700,claimMax:600};

/** The same page, however the address was written: no fragment, no trailing slash, no "www.", lower-case host. */
export function normalizeUrl(url:string):string|null{
  try{
    const u=new URL(url.trim());
    if(u.protocol!=="https:"&&u.protocol!=="http:")return null;
    u.hash="";
    const host=u.hostname.replace(/^www\./,"").toLowerCase();
    return `${host}${u.pathname.replace(/\/+$/,"")}${u.search}`;
  }catch{return null;}
}

export const slugify=(title:string)=>title.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-+|-+$/g,"").slice(0,64).replace(/-+$/,"");

const clean=(text:string,max:number)=>text.replace(/\s+/g," ").trim().slice(0,max);
const TERM=/^[\p{L}\p{N}][\p{L}\p{N} .'’-]{1,58}[\p{L}\p{N}]$/u;

export interface DraftContext{
  /** Normalized URLs of the pages the model opened, from the API's own fetch results. */
  fetched:ReadonlySet<string>;
  checkedAt:string;
  since:string;
  leads:StoredDraft["leads"];
  /** Fallback coverage words, from the story's headlines. */
  terms:readonly string[];
}

export type DraftCheck={ok:true;draft:StoredDraft}|{ok:false;reason:string;notes:string[]};

/** Checks a model draft against the sourcing bar and the pages actually opened; returns the cleaned draft or why it fails. */
export function checkDraft(output:DraftOutput,context:DraftContext,rules=DRAFT_RULES):DraftCheck{
  const notes:string[]=[];
  if(!output.publish)return {ok:false,reason:clean(output.skipReason,300)||"The model chose not to publish it.",notes};
  const title=clean(output.title,rules.titleMax);
  const lede=clean(output.lede,rules.ledeMax);
  if(!title||!lede)return {ok:false,reason:"No title or lede.",notes};
  const claims:SpotlightClaim[]=[];
  for(const claim of output.claims.slice(0,rules.maxClaims)){
    const text=clean(claim.text,rules.claimMax);
    if(!text)continue;
    const sources:SpotlightSource[]=[];
    for(const source of claim.sources){
      const key=normalizeUrl(source.url);
      const label=`${source.name||"source"} (${source.url})`;
      if(!key||!source.url.startsWith("https://")){notes.push(`Dropped a source that is not an https page: ${label}`);continue;}
      if(!context.fetched.has(key)){notes.push(`Dropped a source the model did not open during research: ${label}`);continue;}
      const citation={name:clean(source.name,120)||citationHost(source.url),url:source.url.trim(),publishedAt:source.publishedAt.trim(),...(source.primary?{primary:true}:{})};
      const problem=citationProblem([citation],"unverified",context.checkedAt);
      if(problem){notes.push(`Dropped a source (${problem})`);continue;}
      if(!sources.some((s)=>normalizeUrl(s.url)===key))sources.push(citation);
    }
    if(!sources.length){notes.push(`Dropped a claim with no usable source: "${text.slice(0,90)}"`);continue;}
    let status=claim.status;
    if(status==="reported"&&citationProblem(sources,"reported",context.checkedAt)){
      status="unverified";
      notes.push(`Marked unverified, since only one publisher backs it and none is the primary source: "${text.slice(0,90)}"`);
    }
    claims.push({text:status!==claim.status?`${text} Only one publisher confirms this so far.`:text,status,sources});
  }
  const reported=claims.filter((c)=>c.status==="reported").length;
  if(claims.length<rules.minClaims)return {ok:false,reason:`Only ${claims.length} claims passed the checks (needs ${rules.minClaims}).`,notes};
  if(reported<rules.minReported)return {ok:false,reason:`Only ${reported} claims are reported (needs ${rules.minReported}).`,notes};
  const usable=(list:readonly string[])=>[...new Set(list.map((t)=>clean(t,60)).filter((t)=>TERM.test(t)))].slice(0,rules.maxTerms);
  // The headlines' own shared words stand in only when the model gives no usable ones.
  const terms=usable(output.coverageTerms).length?usable(output.coverageTerms):usable(context.terms);
  if(!terms.length)return {ok:false,reason:"No words to find its coverage by.",notes};
  const category=output.category==="none"?undefined:output.category;
  const topic=category?undefined:clean(output.topic,40)||"AI";
  const slug=slugify(title);
  if(!slug)return {ok:false,reason:"The title gives no usable address.",notes};
  return {ok:true,draft:{slug,title,lede,...(category?{category}:{topic}),claims,coverageTerms:terms,leftOut:clean(output.leftOut,400),since:context.since,checkedAt:context.checkedAt,notes,leads:context.leads}};
}

const escape=(text:string)=>text.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
/** Headlines that end in a social site's name are posts, not reporting. */
const SOCIAL_HEADLINE=/\s[-–—]\s(?:X|Twitter|Instagram|TikTok|Facebook|Threads)$/i;

/** An approved draft as a Spotlight, with its coverage found by the draft's own words. */
export function draftSpotlight(draft:StoredDraft):Spotlight{
  return {
    slug:draft.slug,eyebrow:"In focus",title:draft.title,lede:draft.lede,
    ...(draft.category?{category:draft.category}:{topic:draft.topic??"AI"}),
    claims:draft.claims,since:draft.since,checkedAt:draft.checkedAt,
    likePatterns:draft.coverageTerms.map((term)=>`%${term.replace(/[%_\\]/g,"")}%`),
    headline:new RegExp(draft.coverageTerms.map((term)=>`(?<![\\p{L}\\p{N}])${escape(term)}(?![\\p{L}\\p{N}])`).join("|"),"iu"),
    noise:SOCIAL_HEADLINE,
  };
}

/** Pages the model opened, from the API's fetch results: the only pages a draft may cite. */
export function fetchedPages(blocks:readonly BetaContentBlock[],into=new Map<string,{url:string;title:string|null}>()){
  for(const block of blocks){
    if(block.type!=="web_fetch_tool_result"||block.content.type!=="web_fetch_result")continue;
    const key=normalizeUrl(block.content.url);
    if(key&&!into.has(key))into.set(key,{url:block.content.url,title:block.content.content.title??null});
  }
  return into;
}

