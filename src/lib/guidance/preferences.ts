import {z} from "zod";

export const TIME_HORIZONS=["under-3-years","3-to-7-years","8-plus-years"] as const;
export const GOALS=["protect-capital","balanced-growth","long-term-growth"] as const;
export const LOSS_TOLERANCES=["low","medium","high"] as const;
export const EMERGENCY_SAVINGS=["funded","building","not-started"] as const;
export const HIGH_INTEREST_DEBT=["none","yes","not-sure"] as const;
export const CONTRIBUTION_STYLES=["recurring","lump-sum","both"] as const;
export const LIQUIDITY_NEEDS=["within-2-years","2-to-5-years","5-plus-years"] as const;

export const personalPreferencesSchema=z.object({
  timeHorizon:z.enum(TIME_HORIZONS),
  goal:z.enum(GOALS),
  lossTolerance:z.enum(LOSS_TOLERANCES),
  emergencySavings:z.enum(EMERGENCY_SAVINGS),
  highInterestDebt:z.enum(HIGH_INTEREST_DEBT),
  contributionStyle:z.enum(CONTRIBUTION_STYLES),
  liquidityNeed:z.enum(LIQUIDITY_NEEDS),
}).strict();

export type PersonalPreferences=z.infer<typeof personalPreferencesSchema>;
