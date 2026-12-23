import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import {betaZodOutputFormat} from "@anthropic-ai/sdk/helpers/beta/zod";
import {CLASSIFIER_PROMPT_VERSION,CLASSIFIER_SYSTEM_PROMPT,classificationSchema,classifierUserMessage,type ClassificationOutput} from "./classification-schema";

export const DEFAULT_CLASSIFIER_MODEL="claude-opus-5-5";

export function classifierModel(){
  return process.env.THREAT_CLASSIFIER_MODEL?.trim()||DEFAULT_CLASSIFIER_MODEL;
}

export interface ClassifierStoryInput {
  sourceName:string;
  title:string;
  publishedAt:string;
  summary:string|null;
  url:string;
}

export type ClassifierResult=
  |{status:"classified";model:string;requestedModel:string;promptVersion:number;classifiedAt:string;output:ClassificationOutput;stopReason:string|null;usage:Record<string,unknown>}
  |{status:"refused";model:string;requestedModel:string;promptVersion:number;classifiedAt:string;stopReason:string;usage:Record<string,unknown>};

let client:Anthropic|null=null;
function getClient(){
  client??=new Anthropic();
  return client;
}

// Models whose request surface accepts server-side refusal fallbacks.
const FALLBACK_MODELS=new Set(["claude-opus-5-5","claude-opus-5","claude-fable-5-1","claude-fable-5-2","claude-sonnet-5-5"]);

export async function classifyStory(story:ClassifierStoryInput):Promise<ClassifierResult>{
  const requestedModel=classifierModel();
  const useFallbacks=FALLBACK_MODELS.has(requestedModel);
  const response=await getClient().beta.messages.parse({
    model:requestedModel,
    max_tokens:4000,
    ...(useFallbacks?{betas:["server-side-fallback-2026-07-01"],fallbacks:"default" as const}:{}),
    output_config:{effort:"low",format:betaZodOutputFormat(classificationSchema)},
    system:[{type:"text",text:CLASSIFIER_SYSTEM_PROMPT,cache_control:{type:"ephemeral"}}],
    messages:[{role:"user",content:classifierUserMessage(story)}],
  });
  const classifiedAt=new Date().toISOString();
  const usage={...response.usage} as Record<string,unknown>;
  if(response.stop_reason==="refusal"||!response.parsed_output){
    return {status:"refused",model:response.model,requestedModel,promptVersion:CLASSIFIER_PROMPT_VERSION,classifiedAt,stopReason:response.stop_reason??"unparsed",usage};
  }
  const output=response.parsed_output;
  // Enforce the schema's documented limits even if the model overshoots them.
  const normalized:ClassificationOutput={
    ...output,
    domains:output.domains.slice(0,3),
    signals:output.relevant?output.signals.slice(0,3):[],
    entities:output.entities.slice(0,5),
  };
  return {status:"classified",model:response.model,requestedModel,promptVersion:CLASSIFIER_PROMPT_VERSION,classifiedAt,output:normalized,stopReason:response.stop_reason,usage};
}
