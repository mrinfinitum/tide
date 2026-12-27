import "server-only";
import {after} from "next/server";
import {COLUMNS_PROVIDER,type StoredColumn} from "@/lib/data/repositories/columns";
import type {IngestionStatus} from "@/lib/data/repositories/news";
import {bucketIso,cachedColumns,cachedLatestRun} from "@/lib/data/cached-reads";
import {refreshColumns} from "./refresh";
import {COLUMN_WRITERS,interleaveByWriter,type ColumnStance} from "./writers";

/** With a daily cron as the floor, the columns count as stale only once a whole day has gone without a run. */
export const COLUMNS_STALE_AFTER_MINUTES=27*60;

export interface ColumnsPage {asOf:string;items:StoredColumn[];lastRun:IngestionStatus|null;stale:boolean;error:string|null}

/**
 * The stored columns, newest first, dealt out by writer in rounds (at most `perWriter` each). After the page is
 * sent, a refresh runs if the last one began more than COLUMNS_REFRESH_MINUTES ago.
 */
export async function loadColumns(input:{limit:number;perWriter:number;stance?:ColumnStance;writer?:string;now?:Date}):Promise<ColumnsPage>{
  const now=input.now??new Date();
  const asOf=now.toISOString();
  after(async()=>{try{await refreshColumns();}catch{/* logged by the run row when it got that far */}});
  const writers=input.writer?[input.writer]:input.stance?COLUMN_WRITERS.filter((w)=>w.stance===input.stance).map((w)=>w.key):undefined;
  try{
    const [rows,lastRun]=await Promise.all([
      cachedColumns({asOfIso:bucketIso(asOf),limit:Math.max(200,input.limit*4),writers}),
      cachedLatestRun(COLUMNS_PROVIDER),
    ]);
    const minutes=lastRun?.completedAt?(now.getTime()-Date.parse(lastRun.completedAt))/60_000:null;
    return {asOf,items:interleaveByWriter(rows,input.perWriter,input.limit),lastRun,stale:minutes===null||minutes>COLUMNS_STALE_AFTER_MINUTES,error:null};
  }catch{
    return {asOf,items:[],lastRun:null,stale:true,error:"Columns are unavailable right now; nothing is shown in their place."};
  }
}
