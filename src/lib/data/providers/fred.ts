import "server-only";
import { z } from "zod";
import type { ObservationProvider, ProviderFetchResult } from "@/lib/data/types";
import { fredSeriesSymbols } from "./fred-series";

const fredResponseSchema = z.object({
  observations: z.array(z.object({ date: z.string(), value: z.string(), realtime_start: z.string().optional(), realtime_end: z.string().optional() })),
});

export class FredProvider implements ObservationProvider {
  readonly id = "fred";
  constructor(private readonly apiKey = process.env.FRED_API_KEY) {
    if (!apiKey) throw new Error("FRED_API_KEY is not configured");
  }

  async fetchSeries(symbol: string, options: { startDate?: string; endDate?: string } = {}): Promise<ProviderFetchResult> {
    if (!fredSeriesSymbols.has(symbol)) throw new Error(`Unsupported FRED series: ${symbol}`);
    const fetchedAt = new Date().toISOString();
    const params = new URLSearchParams({ series_id: symbol, api_key: this.apiKey!, file_type: "json", sort_order: "asc" });
    if (options.startDate) params.set("observation_start", options.startDate);
    if (options.endDate) params.set("observation_end", options.endDate);
    const response = await fetch(`https://api.stlouisfed.org/fred/series/observations?${params}`, { next: { revalidate: 0 }, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`FRED request failed (${response.status}) for ${symbol}`);
    const parsed = fredResponseSchema.safeParse(await response.json());
    if (!parsed.success) throw new Error(`FRED returned an invalid response for ${symbol}`);
    const observations = parsed.data.observations.flatMap((row) => {
      if (row.value === ".") return [];
      const value = Number(row.value);
      if (!Number.isFinite(value)) return [];
      return [{ symbol, observationDate: row.date, releaseDate: null, availableAt: fetchedAt, value, revisionNumber: 0, sourceTimestamp: row.realtime_start ?? null }];
    });
    return { symbol, observations, fetchedAt };
  }
}
