import "server-only";
import {databaseDateString,databaseTimestampString,queryRows} from "@/lib/db/server";

export interface StoredFredObservation {
  symbol: string;
  observationDate: string;
  availableAt: string;
  sourceTimestamp: string | null;
  value: number;
  revisionNumber: number;
}

export interface FredHistoryResult {
  histories: Map<string, StoredFredObservation[]>;
  error: string | null;
}

/** One stored observation row, as plain JSON (cacheable). */
export interface FredObservationRow {symbol:string;observationDate:string;availableAt:string;value:number;revisionNumber:number;sourceTimestamp:string|null}

/** The latest revision of each stored observation for these symbols since a date, newest date first. Older
 *  revisions stay in the table (and in the jobs' own reads); pages only ever use the latest, so the database sends
 *  one row per date instead of every revision. */
export async function readFredRows(symbols: readonly string[], since = "2025-01-01"): Promise<FredObservationRow[]> {
  if(!symbols.length)return [];
  const placeholders=symbols.map((_,index)=>`$${index+1}`).join(",");
  const data=await queryRows<{symbol:string;observation_date:string|Date;available_at:string|Date;value:number|string;revision_number:number;source_timestamp:string|Date|null}>(`select distinct on (indicator.symbol,observation.observation_date) indicator.symbol,observation.observation_date,observation.available_at,observation.value,observation.revision_number,observation.source_timestamp
    from public.indicator_observations observation
    join public.indicators indicator on indicator.id=observation.indicator_id
    where indicator.symbol in (${placeholders}) and observation.observation_date >= $${symbols.length+1}::date
    order by indicator.symbol,observation.observation_date desc,observation.revision_number desc`,[...symbols,since]);
  return data.map((row)=>({symbol:row.symbol,observationDate:databaseDateString(row.observation_date),availableAt:databaseTimestampString(row.available_at),value:Number(row.value),revisionNumber:row.revision_number,sourceTimestamp:row.source_timestamp===null?null:databaseTimestampString(row.source_timestamp)}));
}

/** The latest revision of each observation date, per symbol (rows arrive newest date and revision first). */
export function fredHistoriesFromRows(rows: readonly FredObservationRow[]): FredHistoryResult {
  if(!rows.length)return{histories:new Map(),error:"Configured indicator observations were not found"};
  const histories = new Map<string, StoredFredObservation[]>();
  for (const row of rows) {
    const existing = histories.get(row.symbol) ?? [];
    if (existing.some((item) => item.observationDate === row.observationDate)) continue;
    existing.push({ symbol:row.symbol, observationDate:row.observationDate, availableAt:row.availableAt, sourceTimestamp:row.sourceTimestamp, value:row.value, revisionNumber:row.revisionNumber });
    histories.set(row.symbol, existing);
  }
  return { histories, error: null };
}

export async function getFredHistories(symbols: readonly string[], since = "2025-01-01"): Promise<FredHistoryResult> {
  try {
    if(!symbols.length)return{histories:new Map(),error:"No indicators were requested"};
    return fredHistoriesFromRows(await readFredRows(symbols, since));
  } catch (error) {
    return { histories: new Map(), error: error instanceof Error ? error.message : "Unable to load FRED observations" };
  }
}

export const getIndicatorHistories=getFredHistories;
