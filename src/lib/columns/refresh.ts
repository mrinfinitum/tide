import "server-only";
import {fetchWriterFeeds} from "@/lib/data/providers/columns";
import {finishIngestionRun} from "@/lib/data/repositories/ingestion";
import {claimColumnsRefresh,insertColumns} from "@/lib/data/repositories/columns";
import {COLUMN_WRITERS} from "./writers";

/** A page view refreshes the columns when the last run began longer ago than this. A daily cron is the floor. */
export const COLUMNS_REFRESH_MINUTES=60;

export interface ColumnsRefreshResult {runId:string;status:string;writers:number;newColumns:number;errors:{source:string;message:string}[]}

/** Fetches every writer's feed and stores new columns. Returns null when a run started too recently. */
export async function refreshColumns(minIntervalMinutes=COLUMNS_REFRESH_MINUTES):Promise<ColumnsRefreshResult|null>{
  const startedAt=new Date().toISOString();
  const runId=await claimColumnsRefresh({startedAt,minIntervalMinutes,requested:COLUMN_WRITERS.length,metadata:{writers:COLUMN_WRITERS.map((w)=>w.key)}});
  if(!runId)return null;
  const results=await fetchWriterFeeds(startedAt);
  const errors=results.filter((result)=>result.error).map((result)=>({source:result.writer.key,message:result.error as string}));
  let written=0;
  try{written=await insertColumns(results.flatMap((result)=>result.items));}
  catch(error){errors.push({source:"database",message:error instanceof Error?error.message:"Unknown error"});}
  const failedDb=errors.some((error)=>error.source==="database");
  const successful=results.length-errors.filter((error)=>error.source!=="database").length;
  const status=errors.length===0?"success":successful>0&&!failedDb?"partial":"failed";
  await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status,successfulSeries:successful,failedSeries:results.length-successful,observationsWritten:written,errors});
  return {runId,status,writers:results.length,newColumns:written,errors};
}
