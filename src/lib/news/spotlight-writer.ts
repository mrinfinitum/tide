import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import {betaZodOutputFormat} from "@anthropic-ai/sdk/helpers/beta/zod";
import type {BetaMessageParam} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import {z} from "zod";
import {draftSchema,fetchedPages,type DraftOutput} from "./spotlight-draft";
import type {StoryCluster} from "./story-picker";

// The model calls behind the daily "In focus" drafts: pick the stories worth a panel, research each with web search
// and page fetches, then write the draft in a fixed shape. Every page the model opened is collected from the API's
// own fetch results, so checkDraft can refuse any source the model did not actually read.

export const DEFAULT_SPOTLIGHT_MODEL="claude-opus-5-5";
export const spotlightModel=()=>process.env.SPOTLIGHT_MODEL?.trim()||DEFAULT_SPOTLIGHT_MODEL;

/** Hard limits per story, so one day's run has a known ceiling on searches and pages. */
export const RESEARCH_LIMITS={searches:5,fetches:8,pageTokens:10_000,continuations:4,maxTokens:16_000};

/** Social sites are never sources; the tools refuse them outright. */
const BLOCKED=["instagram.com","x.com","twitter.com","tiktok.com","facebook.com","threads.net"];
const FALLBACK_MODELS=new Set(["claude-opus-5-5","claude-opus-5","claude-fable-5-1","claude-fable-5-2","claude-sonnet-5-5"]);

let client:Anthropic|null=null;
const getClient=()=>client??=new Anthropic();
const fallbacks=(model:string)=>FALLBACK_MODELS.has(model)?{betas:["server-side-fallback-2026-07-01"],fallbacks:"default" as const}:{};

export interface Usage{input:number;output:number;searches:number;fetches:number}
const addUsage=(total:Usage,usage:{input_tokens?:number|null;output_tokens?:number|null;server_tool_use?:{web_search_requests?:number|null;web_fetch_requests?:number|null}|null})=>{
  total.input+=usage.input_tokens??0;total.output+=usage.output_tokens??0;
  total.searches+=usage.server_tool_use?.web_search_requests??0;total.fetches+=usage.server_tool_use?.web_fetch_requests??0;
};
export const emptyUsage=():Usage=>({input:0,output:0,searches:0,fetches:0});

const RULES=`Frontier Drift (frontierdrift.org) is a site that aims to be a source of truth about AI: every claim is cited and checked.
Sourcing rules, strictly:
- A claim is "reported" only with a primary source (the company's own announcement, a paper, a filing, a court or government document, an on-record interview) or two independent publishers (different websites and owners).
- Anything resting on one person's word, a company's unverified boast, one demo, or a page you could not read is "unverified", and the text says why.
- Social media posts and aggregator accounts are never sources. They can only point to a story.
- Use only numbers, quotes and dates that appear in the pages you opened. Do not round numbers up or make them stronger. Quote people exactly, or paraphrase without quote marks.
- Leave out gossip and personal-life remarks.
Write in plain English for a general reader: short sentences, no unexplained jargon.`;

const clusterText=(cluster:StoryCluster)=>cluster.headlines.map((h)=>`- ${h.title} (${h.publisher}, ${h.publishedAt.slice(0,10)}) ${h.url}`).join("\n");

const pickSchema=z.object({picks:z.array(z.object({
  story:z.number().int().describe("The story's number from the list."),
  why:z.string().describe("One sentence on why it matters."),
})).describe("At most the requested number of stories, most significant first. Empty if none is worth a panel.")});

/** Of the most-covered stories, the ones worth an "In focus" panel, by significance rather than volume. */
export async function chooseStories(clusters:readonly StoryCluster[],covered:readonly string[],limit:number,today:string,usage:Usage,signal?:AbortSignal):Promise<{index:number;why:string}[]>{
  if(!clusters.length||limit<1)return [];
  const model=spotlightModel();
  const list=clusters.map((cluster,i)=>`Story ${i+1} (${cluster.publishers} publishers):\n${clusterText(cluster)}`).join("\n\n");
  const response=await getClient().beta.messages.parse({
    model,max_tokens:4000,...fallbacks(model),
    output_config:{effort:"low",format:betaZodOutputFormat(pickSchema)},
    system:`${RULES}\nYou choose which of today's stories deserve an "In focus" panel: a short, sourced explainer at the top of the News page.`,
    messages:[{role:"user",content:`Today is ${today}. Here are the most-covered stories in the site's news feeds over the last two days.\n\n${list}\n\nAlready covered (do not pick these again):\n${covered.map((c)=>`- ${c}`).join("\n")||"- none"}\n\nPick at most ${limit}. Good picks: frontier AI labs and models, AI chips and compute, major AI policy, law or court rulings, big AI safety, security or misuse incidents, AI's effect on jobs and the economy, serious science about AI and minds. Rank by significance, not virality. Some listed stories are the same story under different words: pick such a story once. Skip celebrity news, product reviews, stock moves, deals pages, rumours and anything not really about AI. It is fine to pick none.`}],
  },{signal});
  addUsage(usage,response.usage);
  if(response.stop_reason==="refusal"||!response.parsed_output)return [];
  return response.parsed_output.picks.filter((p)=>p.story>=1&&p.story<=clusters.length).slice(0,limit).map((p)=>({index:p.story-1,why:p.why.slice(0,300)}));
}

export interface Research{notes:string;fetched:Map<string,{url:string;title:string|null}>;stopReason:string|null}

/** Researches one story with web search and page fetches; returns the model's notes and the pages it opened. */
export async function researchStory(cluster:StoryCluster,today:string,usage:Usage,signal?:AbortSignal,limits=RESEARCH_LIMITS):Promise<Research>{
  const model=spotlightModel();
  const messages:BetaMessageParam[]=[{role:"user",content:`Today is ${today}. Research this AI story for an "In focus" panel.\n\nHeadlines from the site's feeds:\n${clusterText(cluster)}\n\nFind the primary source if one exists, and at least two independent publishers. Open every page you might cite with the fetch tool: a page you have not opened cannot be cited. Then write research notes: 4 to 7 key facts, the most important first, each with the exact URL of the page you opened, the publisher's name, the publication date the page gives (YYYY-MM-DD), and whether it is the primary source. Say which facts rest on one person's word or on a page you could not read. Add one or two background facts only if they help a reader. If the story is not significant, not really about AI, or cannot meet the sourcing rules, say so plainly.`}];
  const fetched=new Map<string,{url:string;title:string|null}>();
  let notes="",stopReason:string|null=null;
  for(let turn=0;turn<=limits.continuations;turn++){
    const response=await getClient().beta.messages.stream({
      model,max_tokens:limits.maxTokens,...fallbacks(model),
      output_config:{effort:"medium"},
      system:`${RULES}\nYou research one story for the site's editors. Your notes are checked by code: any source URL that is not a page you opened with the fetch tool is thrown away.`,
      tools:[
        {type:"web_search_20260318",name:"web_search",max_uses:limits.searches,allowed_callers:["direct"],blocked_domains:BLOCKED},
        {type:"web_fetch_20260318",name:"web_fetch",max_uses:limits.fetches,allowed_callers:["direct"],blocked_domains:BLOCKED,max_content_tokens:limits.pageTokens},
      ],
      messages,
    },{signal}).finalMessage();
    addUsage(usage,response.usage);
    fetchedPages(response.content,fetched);
    stopReason=response.stop_reason;
    notes=response.content.flatMap((block)=>block.type==="text"?[block.text]:[]).join("\n").trim()||notes;
    // A long server-tool turn pauses; sending its content back lets it carry on where it stopped.
    if(response.stop_reason!=="pause_turn")break;
    messages.push({role:"assistant",content:response.content});
  }
  return {notes,fetched,stopReason};
}

/** Turns research notes into a draft in the fixed shape; checkDraft then decides what survives. */
export async function writeDraft(cluster:StoryCluster,research:Research,today:string,usage:Usage,signal?:AbortSignal):Promise<DraftOutput|null>{
  const model=spotlightModel();
  const pages=[...research.fetched.values()].map((p)=>`- ${p.url}${p.title?` (${p.title})`:""}`).join("\n")||"- none";
  const response=await getClient().beta.messages.parse({
    model,max_tokens:8000,...fallbacks(model),
    output_config:{effort:"medium",format:betaZodOutputFormat(draftSchema)},
    system:`${RULES}\nYou write one "In focus" panel from research notes. Cite only pages from the list of opened pages, with their exact URLs.`,
    messages:[{role:"user",content:`Today is ${today}.\n\nThe story's headlines:\n${clusterText(cluster)}\n\nPages opened during research (the only ones you may cite):\n${pages}\n\nResearch notes:\n${research.notes||"(none)"}\n\nWrite the panel. If the notes do not support at least three sourced claims, two of them reported, set publish to false.`}],
  },{signal});
  addUsage(usage,response.usage);
  if(response.stop_reason==="refusal")return null;
  return response.parsed_output??null;
}
