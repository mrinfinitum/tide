export type Direction = "up" | "down" | "flat";
export type Tone = "positive" | "negative" | "neutral";

export interface TideIndicator {
  id: string;
  label: string;
  score: number;
  state: string;
  direction: Direction;
  tone: Tone;
  change7d?: number;
  change30d?: number;
  detail: string;
  source?: string;
  scoreSource?: string;
  scoreConfidence?: number;
}

export interface TodayDashboard {
  asOf: string;
  dataStatus?: string;
  regime: { label: string; description: string; confidence: number; tone: Tone; score?:number; version?:number; isLive?:boolean };
  tides: TideIndicator[];
}
