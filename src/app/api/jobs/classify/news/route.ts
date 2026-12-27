import {NextResponse} from "next/server";
import {READS_CHANGED_BY,withReadRefresh} from "@/lib/data/refresh-reads";
import {z} from "zod";
import {insertClassification,listUnclassifiedItems,type StoredNewsItem} from "@/lib/data/repositories/news";
import {isAuthorizedJob} from "@/lib/jobs/auth";
import {KEYWORD_TAGGER_MODEL,tagStory} from "@/lib/threat/keyword-tagger";
import {activeTagger} from "@/lib/threat/tagger-config";

export const maxDuration=300;

const requestSchema=z.object({limit:z.number().int().min(1).max(1000).optional()});
const LOOKBACK_DAYS=7;
// Keyword tagging is free and local, so it can clear the whole backlog each run.
const KEYWORD_LIMIT=1000;
// Claude tagging is billed per story, so each run is kept small.
const CLAUDE_LIMIT=30;
const CLAUDE_CONCURRENCY=4;

type Outcome="classified"|"refused";

async function tagWithKeywords(item:StoredNewsItem,version:number):Promise<Outcome>{
  const result=tagStory(item);
  await insertClassification({newsItemId:item.id,status:"classified",model:KEYWORD_TAGGER_MODEL,requestedModel:KEYWORD_TAGGER_MODEL,promptVersion:version,classifiedAt:new Date().toISOString(),relevant:result.relevant,stage:result.stage,harmTarget:result.harmTarget,economicRelevance:result.economicRelevance,domains:result.domains,signals:result.signals,entities:result.entities,neutralSummary:null,stopReason:null,usage:{}});
  return "classified";
}

async function tagWithClaude(item:StoredNewsItem):Promise<Outcome>{
  // Loaded only when Claude tagging is switched on, so the default path never touches the SDK.
  const {classifyStory}=await import("@/lib/threat/classifier");
  const result=await classifyStory(item);
  if(result.status==="refused"){
    await insertClassification({newsItemId:item.id,status:"refused",model:result.model,requestedModel:result.requestedModel,promptVersion:result.promptVersion,classifiedAt:result.classifiedAt,relevant:null,stage:null,harmTarget:null,economicRelevance:null,domains:[],signals:[],entities:[],neutralSummary:null,stopReason:result.stopReason,usage:result.usage});
    return "refused";
  }
  const output=result.output;
  await insertClassification({newsItemId:item.id,status:"classified",model:result.model,requestedModel:result.requestedModel,promptVersion:result.promptVersion,classifiedAt:result.classifiedAt,relevant:output.relevant,stage:output.stage,harmTarget:output.harm_target,economicRelevance:output.economic_relevance,domains:output.domains,signals:output.signals,entities:output.entities,neutralSummary:output.neutral_summary,stopReason:result.stopReason,usage:result.usage});
  return "classified";
}

function errorMessage(error:unknown){
  if(error&&typeof error==="object"&&"status" in error&&"message" in error)return `Anthropic ${String(error.status??"")} ${String(error.message)}`;
  return error instanceof Error?error.message:"Unknown error";
}

function isAuthError(error:unknown){
  return Boolean(error&&typeof error==="object"&&"status" in error&&(error.status===401||error.status===403));
}

async function classify(request:Request){
  if(!isAuthorizedJob(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  const parsed=requestSchema.safeParse(request.method==="GET"?{}:await request.json().catch(()=>({})));
  if(!parsed.success)return NextResponse.json({error:"Invalid request",details:z.flattenError(parsed.error)},{status:400});
  const tagger=activeTagger();
  const limit=Math.min(parsed.data.limit??(tagger.kind==="claude"?CLAUDE_LIMIT:KEYWORD_LIMIT),tagger.kind==="claude"?100:KEYWORD_LIMIT);
  const since=new Date(Date.now()-LOOKBACK_DAYS*86_400_000).toISOString();
  const items=await listUnclassifiedItems(tagger.version,since,limit);

  const counts={classified:0,refused:0,failed:0};
  const errors:{newsItemId:string;message:string}[]=[];
  let cursor=0;
  async function worker(){
    while(cursor<items.length){
      const item=items[cursor++];
      try{counts[tagger.kind==="claude"?await tagWithClaude(item):await tagWithKeywords(item,tagger.version)]+=1;}
      catch(error){
        counts.failed+=1;
        // Failed stories are not stored, so they are retried on the next run.
        errors.push({newsItemId:item.id,message:errorMessage(error)});
        if(isAuthError(error))cursor=items.length;
      }
    }
  }
  const concurrency=tagger.kind==="claude"?CLAUDE_CONCURRENCY:1;
  await Promise.all(Array.from({length:Math.min(concurrency,items.length)},worker));
  const status=counts.failed===0?"success":counts.classified+counts.refused>0?"partial":"failed";
  return NextResponse.json({status,tagger:tagger.kind,version:tagger.version,pending:items.length,...counts,errors:errors.slice(0,10)},{status:status==="failed"&&items.length>0?502:200});
}

export const GET=withReadRefresh(READS_CHANGED_BY.newsClassify,classify);export const POST=withReadRefresh(READS_CHANGED_BY.newsClassify,classify);
