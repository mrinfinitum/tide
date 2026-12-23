import type {Tone} from "../types/dashboard";

export interface BeginnerBrief {
  topic:string;
  state:string;
  tone:Tone;
  summary:string;
  meaning:string;
  mayFavor:string[];
  watch:string[];
}

export interface PlaybookAction {
  label:string;
  state:string;
  explanation:string;
  tone:Tone;
}

export interface AssetFit {
  asset:string;
  state:string;
  explanation:string;
  tone:Tone;
}

export interface InvestmentPlaybook {
  state:string;
  tone:Tone;
  summary:string;
  actions:PlaybookAction[];
  assets:AssetFit[];
  watch:string[];
}

export interface PersonalEvidence {
  label:string;
  value:string;
}

export interface MarketEvidence extends PersonalEvidence {
  source:string;
  observedAt:string;
}

export interface PersonalConclusion {
  label:string;
  state:string;
  tone:Tone;
  explanation:string;
  personalEvidence:PersonalEvidence[];
  marketEvidence:MarketEvidence[];
}

export interface PersonalGuide {
  state:string;
  tone:Tone;
  summary:string;
  conclusions:PersonalConclusion[];
}

export interface GuideMarketScore {
  label:string;
  score:number|null;
  state:string;
  source:string;
  observedAt:string;
}

export interface GuideMarketContext {
  economic:GuideMarketScore;
  bitcoin:GuideMarketScore;
}
