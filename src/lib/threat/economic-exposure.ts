// Pairs the AI threat picture with official labor and market observations. Pure functions only:
// values are read from stored FRED observations and never estimated.

export interface ObservationPoint {observationDate:string;value:number}

export interface ExposureMetricDefinition {
  symbol:string;
  label:string;
  unit:"percent"|"count"|"thousands"|"index";
  frequency:"daily"|"weekly"|"monthly";
  relatedCategory:"labor_displacement"|"power_concentration";
  note:string;
}

export const EXPOSURE_METRICS:readonly ExposureMetricDefinition[]=[
  {symbol:"UNRATE",label:"Unemployment rate",unit:"percent",frequency:"monthly",relatedCategory:"labor_displacement",note:"Broad labor slack. AI displacement would show up here slowly, if at all."},
  {symbol:"ICSA",label:"Initial jobless claims",unit:"count",frequency:"weekly",relatedCategory:"labor_displacement",note:"The fastest official read on layoffs."},
  {symbol:"PAYEMS",label:"Nonfarm payrolls",unit:"thousands",frequency:"monthly",relatedCategory:"labor_displacement",note:"Total U.S. jobs; month-over-month change shown."},
  {symbol:"NASDAQCOM",label:"Nasdaq Composite",unit:"index",frequency:"daily",relatedCategory:"power_concentration",note:"Where AI capital concentration is priced."},
];

const STALE_AFTER_DAYS={daily:5,weekly:12,monthly:50} as const;

export interface ExposureMetric extends ExposureMetricDefinition {
  status:"live"|"unavailable";
  latest:ObservationPoint|null;
  previous:ObservationPoint|null;
  change:number|null;
  stale:boolean;
}

export function buildExposureMetric(definition:ExposureMetricDefinition,history:readonly ObservationPoint[]|undefined,now:Date):ExposureMetric{
  const sorted=[...(history??[])].filter((item)=>Number.isFinite(item.value)).sort((a,b)=>b.observationDate.localeCompare(a.observationDate));
  const latest=sorted[0]??null;
  const previous=sorted[1]??null;
  if(!latest)return {...definition,status:"unavailable",latest:null,previous:null,change:null,stale:false};
  const ageDays=(now.getTime()-new Date(`${latest.observationDate}T00:00:00Z`).getTime())/86_400_000;
  const change=previous?Math.round((latest.value-previous.value)*1000)/1000:null;
  return {...definition,status:"live",latest,previous,change,stale:ageDays>STALE_AFTER_DAYS[definition.frequency]};
}
