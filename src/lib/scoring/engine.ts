import type { CompositeScoreView, ScoreContribution } from "@/lib/types/domain";
import type { Tone } from "@/lib/types/dashboard";
import { clampScore } from "./calculations";

export interface ScoreFactorDefinition {
  key: string;
  indicator: string;
  weight: number;
  center: number;
  scale: number;
  positiveDirection: 1 | -1;
  explanation: string;
}

export interface ScoreBand { minimum: number; state: string; tone: Tone; }
export interface CompositeScoreDefinition {
  key: string;
  label: string;
  version: number;
  description: string;
  minimumCoverage: number;
  factors: readonly ScoreFactorDefinition[];
  bands: readonly ScoreBand[];
}

export interface CalculatedScore extends CompositeScoreView {
  confidence: number;
  version: number;
  isLive: true;
  timestamp: string;
}

const round = (value: number, digits = 2) => Number(value.toFixed(digits));
const normalize = (raw: number, factor: ScoreFactorDefinition) => Math.max(-1, Math.min(1, ((raw - factor.center) / factor.scale) * factor.positiveDirection));

export function calculateCompositeScore(definition: CompositeScoreDefinition, inputs: Readonly<Record<string, number | null | undefined>>, timestamp: string): CalculatedScore | null {
  const totalWeight = definition.factors.reduce((sum, factor) => sum + factor.weight, 0);
  if (totalWeight <= 0 || totalWeight > 50) throw new Error(`${definition.key} weights must total between 1 and 50`);
  const availableWeight = definition.factors.reduce((sum, factor) => Number.isFinite(inputs[factor.key]) ? sum + factor.weight : sum, 0);
  const confidence = availableWeight / totalWeight;
  if (confidence < definition.minimumCoverage) return null;
  const contributions: ScoreContribution[] = definition.factors.map((factor) => {
    const raw = inputs[factor.key];
    const available = typeof raw === "number" && Number.isFinite(raw);
    const normalizedValue = available ? normalize(raw, factor) : 0;
    const contribution = Math.round(normalizedValue * factor.weight);
    return { indicator:factor.indicator, rawValue:available ? raw : null, normalizedValue:round(normalizedValue,4), weight:factor.weight, direction:contribution > 0 ? "up" : contribution < 0 ? "down" : "flat", contribution, timestamp, explanation:available ? factor.explanation : `${factor.indicator} is unavailable and contributes zero.` };
  });
  const score = clampScore(50 + contributions.reduce((sum, item) => sum + item.contribution, 0));
  const band = [...definition.bands].sort((a,b) => b.minimum-a.minimum).find((item) => score >= item.minimum) ?? definition.bands.at(-1);
  if (!band) throw new Error(`${definition.key} requires at least one score band`);
  return { id:definition.key, label:definition.label, score, state:band.state, description:definition.description, tone:band.tone, contributions, confidence:round(confidence,4), version:definition.version, isLive:true, timestamp };
}
