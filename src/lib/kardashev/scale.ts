// The Kardashev scale, as Carl Sagan made it continuous (The Cosmic Connection, 1973): K = (log10 P − 6) / 10, with P
// the power a civilization uses in watts. Type I is 10^16 W, Type II 10^26 W, Type III 10^36 W on this formula.
// Pure functions: every number on the Kardashev page and widget comes from here and the stored series.
import {WORLD_ENERGY_SOURCE,WORLD_ENERGY_TWH} from "./world-energy";

/** Hours in an average year (365.25 days), to turn a year's energy into average power. */
export const HOURS_PER_YEAR=8766;
export const TYPE_WATTS={I:1e16,II:1e26,III:1e36} as const;

/** Average power in watts from a year's energy in terawatt-hours. */
export const twhPerYearToWatts=(twh:number)=>twh*1e12/HOURS_PER_YEAR;

/** Sagan's rating for a power in watts; null for a power that is not positive. */
export function kardashevRating(watts:number):number|null{
  return watts>0&&Number.isFinite(watts)?(Math.log10(watts)-6)/10:null;
}

/** Compound annual growth between two values over a number of years, as a fraction (0.02 = 2% a year). */
export function annualGrowth(from:number,to:number,years:number):number|null{
  return from>0&&to>0&&years>0?(to/from)**(1/years)-1:null;
}

/** Years until a power reaches a target at a constant growth rate; null when it never would. */
export function yearsToReach(watts:number,target:number,growth:number):number|null{
  if(watts>=target)return 0;
  return growth>0&&watts>0?Math.log(target/watts)/Math.log(1+growth):null;
}

export interface KardashevPoint{year:number;twh:number;watts:number;rating:number}
export interface KardashevReading{
  latest:KardashevPoint;
  /** Ten years earlier, for the decade's change. */
  decadeAgo:KardashevPoint|null;
  history:KardashevPoint[];
  /** Average growth in energy use over the last ten years, a fraction per year. */
  decadeGrowth:number|null;
  /** Share of the way from Type 0 to Type I on Sagan's scale (the rating itself, 0 to 1). */
  progressToTypeI:number;
  /** How many times more power Type I needs than humanity uses now. */
  timesToTypeI:number;
  /** Years to Type I if energy use kept growing at the last decade's average rate; null if it is not growing. */
  yearsToTypeI:number|null;
  source:typeof WORLD_ENERGY_SOURCE;
}

/** Humanity's rating from the stored series: the newest year, its history and what Type I would take. */
export function humanityKardashev(series:readonly (readonly [number,number])[]=WORLD_ENERGY_TWH):KardashevReading{
  const history=series.map(([year,twh])=>{const watts=twhPerYearToWatts(twh);return {year,twh,watts,rating:kardashevRating(watts)!};}).toSorted((a,b)=>a.year-b.year);
  const latest=history.at(-1);
  if(!latest)throw new Error("The world energy series is empty");
  const decadeAgo=history.find((point)=>point.year===latest.year-10)??null;
  const decadeGrowth=decadeAgo?annualGrowth(decadeAgo.watts,latest.watts,10):null;
  return {
    latest,decadeAgo,history,decadeGrowth,
    progressToTypeI:Math.max(0,Math.min(1,latest.rating)),
    timesToTypeI:TYPE_WATTS.I/latest.watts,
    yearsToTypeI:decadeGrowth===null?null:yearsToReach(latest.watts,TYPE_WATTS.I,decadeGrowth),
    source:WORLD_ENERGY_SOURCE,
  };
}

/** A rating to three decimals, as Sagan's convention writes it ("Type 0.728"). */
export const formatRating=(rating:number)=>rating.toFixed(3);
/** Watts in scientific notation for display, e.g. 1.90 × 10¹³ W. */
export function formatWatts(watts:number):string{
  const exponent=Math.floor(Math.log10(watts));
  const superscript=String(exponent).replace(/[0-9-]/g,(c)=>"⁰¹²³⁴⁵⁶⁷⁸⁹"["0123456789".indexOf(c)]??"⁻");
  return `${(watts/10**exponent).toFixed(2)} × 10${superscript} W`;
}
