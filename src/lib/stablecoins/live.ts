import "server-only";
import {getFredHistoriesCached} from "@/lib/data/cached-reads";
import type {StoredRegulatoryDocument} from "@/lib/data/repositories/regulatory-documents";
import {cachedRegulatoryDocuments} from "@/lib/data/cached-reads";
import {FEDERAL_REGISTER_SOURCE} from "@/lib/data/providers/federal-register";
import {entityBySlug} from "@/lib/frontier/entities";
import {loadEntityNews,type EntityNews} from "@/lib/frontier/entity-live";
import type {EntityStory} from "@/lib/frontier/entity-news";
import {agentPaymentStories} from "./agents";
import {VIEW_SYMBOLS,buildStablecoinView,type StablecoinView} from "./view";

const NO_ROWS="Configured indicator observations were not found";
const since=(now:Date,days:number)=>new Date(now.getTime()-days*86_400_000).toISOString().slice(0,10);

async function loadView(now:Date,days:number):Promise<{view:StablecoinView;error:string|null}>{
  const {histories,error}=await getFredHistoriesCached(VIEW_SYMBOLS,since(now,days));
  // No stored rows is "no data yet", shown as such; only a failed query is an error.
  return {view:buildStablecoinView(histories,now),error:histories.size||error===NO_ROWS?null:error};
}

async function loadRules(limit:number):Promise<{rules:StoredRegulatoryDocument[];error:string|null}>{
  try{return {rules:await cachedRegulatoryDocuments(FEDERAL_REGISTER_SOURCE.slug,limit),error:null};}
  catch(error){
    // Before the migration that creates the table, say the rules are not stored yet rather than failing the page.
    const missing=(error as {code?:string})?.code==="42P01"||/regulatory_documents/.test(String((error as Error)?.message));
    return {rules:[],error:missing?"US rules are not stored yet.":"US rules could not be loaded right now."};
  }
}

export interface StablecoinPage{view:StablecoinView;viewError:string|null;rules:StoredRegulatoryDocument[];rulesError:string|null;news:EntityNews;agents:EntityStory[]}

export async function loadStablecoinPage(now=new Date()):Promise<StablecoinPage>{
  const stablecoins=entityBySlug("stablecoins")!,coinbase=entityBySlug("coinbase")!;
  const [{view,error:viewError},{rules,error:rulesError},news,coinbaseNews]=await Promise.all([loadView(now,400),loadRules(40),loadEntityNews(stablecoins,now),loadEntityNews(coinbase,now)]);
  return {view,viewError,rules,rulesError,news,agents:agentPaymentStories([news.stories,coinbaseNews.stories])};
}

export interface StablecoinSummary{view:StablecoinView;error:string|null;headlines:EntityStory[];newsStale:boolean;rule:StoredRegulatoryDocument|null}

/** The home widget's data: the view (90 days of history is plenty), the three newest headlines, the newest rule. */
export async function loadStablecoinSummary(now=new Date()):Promise<StablecoinSummary>{
  const [{view,error},news,{rules}]=await Promise.all([loadView(now,100),loadEntityNews(entityBySlug("stablecoins")!,now),loadRules(1)]);
  return {view,error,headlines:news.stories.slice(0,3),newsStale:news.feeds.stale,rule:rules[0]??null};
}
