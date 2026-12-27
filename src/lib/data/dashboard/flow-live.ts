import "server-only";
import {getFredHistoriesCached} from "@/lib/data/cached-reads";
import {calculateCapitalFlowDatasets,FLOW_SYMBOLS} from "@/lib/flows/live";

export async function loadCapitalFlowDatasets(){
  const {histories}=await getFredHistoriesCached(FLOW_SYMBOLS,"2025-01-01");
  return calculateCapitalFlowDatasets(histories);
}
