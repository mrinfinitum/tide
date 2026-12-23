import type { MarketProvider } from "@/lib/data/types";

export type MarketsProvider = MarketProvider;
export const marketsProviderStatus = { connected: false, reason: "Provider not selected for V1" } as const;
