import stored from "./entity-financials.json";
import type {CompanyFinancials} from "@/lib/markets/sec-facts";

/** When the stored SEC figures were last fetched (scripts/fetch-entity-financials.ts). */
export const FINANCIALS_RETRIEVED_AT:string=stored.retrievedAt;

/** A listed company's stored SEC figures, or null when there are none. */
export function financialsFor(ticker:string):CompanyFinancials|null{
  const company=(stored.companies as unknown as Record<string,CompanyFinancials>)[ticker];
  return company&&Object.keys(company.metrics).length?company:null;
}
