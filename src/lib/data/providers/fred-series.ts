import type { IndicatorFrequency } from "@/lib/data/types";

export interface FredSeriesDefinition { symbol: string; name: string; category: string; frequency: IndicatorFrequency; unit: string; }

export const FRED_SERIES = [
  { symbol: "EFFR", name: "Effective Federal Funds Rate", category: "rates", frequency: "daily", unit: "percent" },
  { symbol: "DGS2", name: "2-Year Treasury", category: "rates", frequency: "daily", unit: "percent" },
  { symbol: "DGS10", name: "10-Year Treasury", category: "rates", frequency: "daily", unit: "percent" },
  { symbol: "DFII10", name: "10-Year TIPS Real Yield", category: "rates", frequency: "daily", unit: "percent" },
  { symbol: "M2SL", name: "U.S. M2", category: "liquidity", frequency: "monthly", unit: "billions_usd" },
  { symbol: "WALCL", name: "Federal Reserve Total Assets", category: "liquidity", frequency: "weekly", unit: "millions_usd" },
  { symbol: "WTREGEN", name: "Treasury General Account", category: "liquidity", frequency: "weekly", unit: "millions_usd" },
  { symbol: "RRPONTSYD", name: "Reverse Repo", category: "liquidity", frequency: "daily", unit: "billions_usd" },
  { symbol: "VIXCLS", name: "VIX", category: "markets", frequency: "daily", unit: "index" },
  { symbol: "UNRATE", name: "Unemployment Rate", category: "labor", frequency: "monthly", unit: "percent" },
  { symbol: "PAYEMS", name: "Nonfarm Payrolls", category: "labor", frequency: "monthly", unit: "thousands" },
  { symbol: "ICSA", name: "Initial Claims", category: "labor", frequency: "weekly", unit: "count" },
  { symbol: "CPIAUCSL", name: "Headline CPI", category: "inflation", frequency: "monthly", unit: "index" },
  { symbol: "CPILFESL", name: "Core CPI", category: "inflation", frequency: "monthly", unit: "index" },
  { symbol: "PCEPI", name: "PCE Price Index", category: "inflation", frequency: "monthly", unit: "index" },
  { symbol: "PCEPILFE", name: "Core PCE", category: "inflation", frequency: "monthly", unit: "index" },
  { symbol: "MORTGAGE30US", name: "30-Year Mortgage Rate", category: "housing", frequency: "weekly", unit: "percent" },
  { symbol: "HOUST", name: "Housing Starts", category: "housing", frequency: "monthly", unit: "thousands_annual_rate" },
  { symbol: "PERMIT", name: "Building Permits", category: "housing", frequency: "monthly", unit: "thousands_annual_rate" },
  { symbol: "SP500", name: "S&P 500", category: "markets", frequency: "daily", unit: "index" },
  { symbol: "NASDAQCOM", name: "NASDAQ Composite", category: "markets", frequency: "daily", unit: "index" },
  { symbol: "NASDAQ100", name: "NASDAQ-100", category: "markets", frequency: "daily", unit: "index" },
  { symbol: "DTWEXBGS", name: "Nominal Broad U.S. Dollar Index", category: "markets", frequency: "daily", unit: "index" },
  { symbol: "BAMLH0A0HYM2", name: "ICE BofA U.S. High Yield Option-Adjusted Spread", category: "markets", frequency: "daily", unit: "percent" },
  { symbol: "DCOILWTICO", name: "WTI Crude Oil", category: "markets", frequency: "daily", unit: "usd_per_barrel" },
  { symbol: "PCOPPUSDM", name: "Global Copper Price", category: "markets", frequency: "monthly", unit: "usd_per_metric_ton" },
  { symbol: "EA19MABMM301GYSAM", name: "Euro Area M3 YoY Growth", category: "liquidity", frequency: "monthly", unit: "percent_yoy" },
  { symbol: "ECBASSETSW", name: "ECB Total Assets", category: "liquidity", frequency: "weekly", unit: "millions_eur" },
  { symbol: "JPNMABMM301GYSAM", name: "Japan M3 YoY Growth", category: "liquidity", frequency: "monthly", unit: "percent_yoy" },
  { symbol: "JPNASSETS", name: "Bank of Japan Total Assets", category: "liquidity", frequency: "monthly", unit: "hundred_millions_jpy" },
] as const satisfies readonly FredSeriesDefinition[];

export const fredSeriesSymbols = new Set<string>(FRED_SERIES.map((s) => s.symbol));
