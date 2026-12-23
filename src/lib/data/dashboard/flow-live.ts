import "server-only";
import {getIndicatorHistories} from "@/lib/data/repositories/fred-observations";
import {calculateCapitalFlowDatasets,FLOW_SYMBOLS} from "@/lib/flows/live";

export async function loadCapitalFlowDatasets(){
  const {histories}=await getIndicatorHistories(FLOW_SYMBOLS,"2025-01-01");
  return calculateCapitalFlowDatasets(histories);
}
