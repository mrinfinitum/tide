import { timingSafeEqual } from "node:crypto";
import {READS_CHANGED_BY,withReadRefresh} from "@/lib/data/refresh-reads";
import { NextResponse } from "next/server";
import { z } from "zod";
import { FredProvider } from "@/lib/data/providers/fred";
import { FRED_SERIES } from "@/lib/data/providers/fred-series";
import {createIngestionRun,findIndicatorId,finishIngestionRun,getObservationVersions,insertIndicatorObservations} from "@/lib/data/repositories/ingestion";

export const runtime = "nodejs";
export const maxDuration = 60;

const requestSchema = z.object({ symbols: z.array(z.string()).max(FRED_SERIES.length).optional(), startDate: z.string().date().optional() });
function authorized(request: Request) {
  const expected = process.env.CRON_SECRET;
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!expected || !provided || expected.length !== provided.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
}
function cronStartDate(){const date=new Date();date.setUTCDate(date.getUTCDate()-400);return date.toISOString().slice(0,10);}

async function ingest(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = requestSchema.safeParse(request.method === "GET" ? {} : await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
  const supported = new Set<string>(FRED_SERIES.map((s) => s.symbol));
  const symbols = (parsed.data.symbols ?? FRED_SERIES.map((s) => s.symbol)).filter((s) => supported.has(s));
  const startDate=parsed.data.startDate??(request.method==="GET"?cronStartDate():undefined);
  const startedAt = new Date().toISOString();
  let runId:string;
  try{runId=await createIngestionRun({provider:"fred",startedAt,requestedSeries:symbols.length,metadata:{startDate:startDate??"full-history"}});}catch{return NextResponse.json({error:"Unable to log ingestion run"},{status:500});}
  const provider = new FredProvider();
  const errors: { symbol:string; message:string }[] = [];
  let successful = 0; let written = 0;
  // Four series at a time keeps the whole list within the function's time limit.
  const queue=[...symbols];
  const work=async()=>{for(let symbol=queue.shift();symbol!==undefined;symbol=queue.shift()){
    try {
      const indicatorId=await findIndicatorId(symbol);
      if(!indicatorId)throw new Error("Indicator is not seeded in the database");
      const result = await provider.fetchSeries(symbol, { startDate });
      if (result.observations.length) {
        const firstDate=result.observations[0].observationDate;const lastDate=result.observations.at(-1)!.observationDate;
        const existing=await getObservationVersions(indicatorId,firstDate,lastDate);
        const byDate=new Map<string,{value:number;revision_number:number}[]>();for(const row of existing){const versions=byDate.get(row.observation_date)??[];versions.push({value:Number(row.value),revision_number:row.revision_number});byDate.set(row.observation_date,versions);}
        const rows=result.observations.flatMap((o)=>{const versions=byDate.get(o.observationDate)??[];if(versions.some((version)=>version.value===o.value))return[];const revisionNumber=versions.length?Math.max(...versions.map((version)=>version.revision_number))+1:0;return[{indicatorId,observationDate:o.observationDate,releaseDate:o.releaseDate,availableAt:o.availableAt,value:o.value,revisionNumber,sourceTimestamp:o.sourceTimestamp}];});
        written+=await insertIndicatorObservations(rows);
      }
      successful += 1;
    } catch (error) { errors.push({ symbol, message:error instanceof Error ? error.message : "Unknown error" }); }
  }};
  await Promise.all(Array.from({length:4},work));
  const status = errors.length === 0 ? "success" : successful > 0 ? "partial" : "failed";
  await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status,successfulSeries:successful,failedSeries:errors.length,observationsWritten:written,errors});
  return NextResponse.json({ runId, status, requested:symbols.length, successful, failed:errors.length, observationsWritten:written, errors }, { status: status === "failed" ? 502 : 200 });
}

export const POST = ingest;
export const GET=withReadRefresh(READS_CHANGED_BY.indicators,ingest);
