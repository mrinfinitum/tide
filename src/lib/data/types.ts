export type IndicatorFrequency = "daily" | "weekly" | "monthly" | "quarterly" | "annual" | "irregular";

export interface NormalizedObservation {
  symbol: string;
  observationDate: string;
  releaseDate: string | null;
  availableAt: string;
  value: number;
  revisionNumber: number;
  sourceTimestamp: string | null;
}

export interface ProviderFetchResult {
  symbol: string;
  observations: NormalizedObservation[];
  fetchedAt: string;
}

export interface ObservationProvider {
  readonly id: string;
  fetchSeries(symbol: string, options?: { startDate?: string; endDate?: string }): Promise<ProviderFetchResult>;
}

export interface MarketProvider extends ObservationProvider {}
export interface CryptoProvider extends ObservationProvider {}
export interface HousingProvider extends ObservationProvider {}
