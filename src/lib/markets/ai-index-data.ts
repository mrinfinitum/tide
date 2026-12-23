import "server-only";
import {getFredHistories} from "@/lib/data/repositories/fred-observations";
import {AI_INDEXES,buildAiIndexView,type AiIndexView} from "./ai-index-view";

export interface AiIndexPageData {
  view:AiIndexView;
  error:string|null;
}

/** Loads stored FRED index closes (point-in-time) for the AI Capital market section. */
export async function loadAiIndexView(now=new Date()):Promise<AiIndexPageData>{
  const since=new Date(now);since.setUTCDate(since.getUTCDate()-400);
  const {histories,error}=await getFredHistories(AI_INDEXES.map((index)=>index.symbol),since.toISOString().slice(0,10));
  return {view:buildAiIndexView(histories,now.toISOString()),error};
}
