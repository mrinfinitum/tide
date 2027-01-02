import type {Tone} from "../types/dashboard";

export interface BeginnerBrief {
  topic:string;
  state:string;
  tone:Tone;
  summary:string;
  meaning:string;
  watch:string[];
}
