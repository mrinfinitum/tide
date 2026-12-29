import type {Direction,Tone} from "./dashboard";

export type ProjectStage="announced"|"agreements"|"construction"|"partial-online"|"operational";

export interface ResearchSource {
  name:string;
  url:string;
  publishedAt:string;
  checkedAt:string;
}

export interface AiCapitalProject {
  id:string;
  name:string;
  players:string[];
  location:string;
  stage:ProjectStage;
  spendAmount:string;
  spendContext:string;
  capacityLabel:string;
  summary:string;
  milestone:string;
  spendAreas:string[];
  source:ResearchSource;
  /** Further sources for claims the main source does not make, such as independent reporting. */
  also?:ResearchSource[];
}

export interface EnergyInfrastructureProject {
  id:string;
  name:string;
  aiBuyer:string;
  partners:string[];
  location:string;
  stage:ProjectStage;
  capacityLabel:string;
  spendLabel:string;
  targetDate:string;
  energyType:string;
  summary:string;
  milestone:string;
  source:ResearchSource;
}

export interface AiIndustryNewsItem {
  id:string;
  title:string;
  url:string;
  source:string;
  publishedAt:string;
  summary:string;
  /** The picture the company attached to the post in its own feed (https), when it attached one. */
  image?:string;
}

export interface NasdaqLeader {
  symbol:string;
  name:string;
  role:string;
  price:number|null;
  marketCap:number|null;
  dayChange:number|null;
  oneMonthChange:number|null;
  threeMonthChange:number|null;
  fiftyTwoWeekRange:string|null;
  trend:string;
  direction:Direction;
  tone:Tone;
  insight:string;
  marketStatus:string|null;
  asOf:string|null;
  source:string;
  error?:string;
}

export interface AiCapitalInterpretation {
  state:string;
  underway:number;
  trackedProjects:number;
  energyState:string;
  energyCommitted:number;
  energyUnderway:number;
  trackedEnergyProjects:number;
  economy:string;
  energy:string;
  crypto:string;
  watch:string[];
}
