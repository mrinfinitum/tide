import type { Direction, Tone } from "./dashboard";
import type { MoveReading } from "@/lib/markets/move-level";

export type Timeframe = "1D" | "7D" | "30D" | "90D";
export type Freshness = "fresh" | "stale" | "unavailable";

export interface MetricDatum {
  id: string;
  label: string;
  value: string;
  change?: string;
  trend: string;
  direction: Direction;
  tone: Tone;
  context?: string;
  freshness?: Freshness;
  source?: string;
  observedAt?: string;
  /** Twelve months of the quantity the card shows, oldest first (see lib/data/dashboard/sparklines.ts). */
  spark?: {points:{date:string;value:number}[];label:string};
  /** Markets only: how the latest three-month move reads next to the series' own history (lib/markets/move-level.ts). */
  move?: MoveReading;
}

export interface ScoreContribution {
  indicator: string;
  rawValue: number | null;
  normalizedValue: number;
  weight: number;
  direction: Direction;
  contribution: number;
  timestamp: string;
  explanation: string;
}

export interface CompositeScoreView {
  id: string;
  label: string;
  score: number;
  state: string;
  description: string;
  tone: Tone;
  contributions: ScoreContribution[];
  confidence?: number;
  version?: number;
  isLive?: boolean;
  timestamp?: string;
}

export interface FlowDatum {
  id: string;
  label: string;
  direction: Direction;
  strength: 1 | 2;
  momentum: string;
  confidence: number;
  tone: Tone;
  leader?: boolean;
  isLive?: boolean;
  timeframe?: Timeframe;
  asOf?: string;
  supportingIndicators?: FlowSupportingIndicator[];
}

export interface FlowSupportingIndicator {
  indicator: string;
  change: number | null;
  formattedChange: string;
  direction: Direction;
  source: string;
  observedAt: string;
  explanation: string;
}

export interface CapitalFlowMeaning {
  timeframe: Timeframe;
  headline: string;
  summary: string;
  economy: string;
  investmentLens: string;
  strongest: string[];
  notConfirmed: string[];
  unavailable: string[];
}

export interface SnapshotRow {
  indicator: string;
  current: string;
  shortChange: string;
  threeMonth: string;
  twelveMonth: string;
  trend: string;
  impact: Tone;
  source?: string;
  observedAt?: string;
}
