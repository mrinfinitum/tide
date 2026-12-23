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

export async function getFredHistories(symbols: readonly string[], since = "2025-01-01"): Promise<FredHistoryResult> {
  try {
    if(!symbols.length)return{histories:new Map(),error:"No indicators were requested"};
    const placeholders=symbols.map((_,index)=>`$${index+1}`).join(",");
    const data=await queryRows<{symbol:string;observation_date:string|Date;available_at:string|Date;value:number|string;revision_number:number;source_timestamp:string|Date|null}>(`select indicator.symbol,observation.observation_date,observation.available_at,observation.value,observation.revision_number,observation.source_timestamp
      from public.indicator_observations observation
      join public.indicators indicator on indicator.id=observation.indicator_id
      where indicator.symbol in (${placeholders}) and observation.observation_date >= $${symbols.length+1}::date
      order by observation.observation_date desc,observation.revision_number desc`,[...symbols,since]);
    if(!data.length)return{histories:new Map(),error:"Configured indicator observations were not found"};
    const histories = new Map<string, StoredFredObservation[]>();
    for (const row of data) {
      const existing = histories.get(row.symbol) ?? [];
      const observationDate=databaseDateString(row.observation_date);
      if (existing.some((item) => item.observationDate === observationDate)) continue;
      existing.push({ symbol:row.symbol, observationDate, availableAt:databaseTimestampString(row.available_at), sourceTimestamp:row.source_timestamp===null?null:databaseTimestampString(row.source_timestamp), value:Number(row.value), revisionNumber:row.revision_number });
      histories.set(row.symbol, existing);
    }
    return { histories, error: null };
  } catch (error) {
    return { histories: new Map(), error: error instanceof Error ? error.message : "Unable to load FRED observations" };
  }
}

export const getIndicatorHistories=getFredHistories;
