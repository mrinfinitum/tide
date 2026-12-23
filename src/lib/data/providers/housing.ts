import type { HousingProvider } from "@/lib/data/types";

export type HousingDataProvider = HousingProvider;
export const housingProviderStatus = { connected: false, reason: "Additional official housing sources pending" } as const;
