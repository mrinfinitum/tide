// What US households pay for electricity, from stored, dated copies of EIA's and BLS's published tables. Pure: the
// Energy page's power-bills section shows exactly what these functions return, and every number keeps its source.
//
// EIA's average price is revenue divided by kilowatthours sold, so it moves with how much customers use as well as with
// rates. BLS's consumer price index tracks a fixed basket, so the two are compared as indexes, never on one cents scale.
// EIA's 2026 values are preliminary and will be revised; the stored copies are kept as published, with their dates.

export const RETAIL_PRICE_SOURCE={
  publisher:"US Energy Information Administration",
  title:"Electric Power Monthly",
  annualUrl:"https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_3",
  stateUrl:"https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_b",
  /** EIA's own release date for the tables stored here, and when it says the next comes out. */
  releasedAt:"2026-12-22",
  nextReleaseAt:"2027-01-25",
  dataThrough:"2026-10",
  retrievedAt:"2026-12-27",
  /** EIA: "Values for 2025 and prior years are final. Values for 2026 are preliminary." */
  preliminaryFrom:2026,
} as const;

export const INFLATION_SOURCE={
  publisher:"US Bureau of Labor Statistics",
  title:"Consumer Price Index for All Urban Consumers, all items, US city average (CUUR0000SA0), annual average",
  url:"https://data.bls.gov/timeseries/CUUR0000SA0",
  retrievedAt:"2026-12-27",
} as const;

export const PRICE_FORECAST_SOURCE={
  publisher:"US Energy Information Administration",
  title:"Short-Term Energy Outlook",
  url:"https://www.eia.gov/outlooks/steo/report/elec_coal_renew.php",
  releasedAt:"2026-12-08",
  nextReleaseAt:"2027-01-12",
  retrievedAt:"2026-12-27",
} as const;

/** EIA Table 5.3, residential, annual average, cents per kWh. All final. */
export const RESIDENTIAL_ANNUAL:Readonly<Record<number,number>>={
  2019:13.01,2020:13.15,2021:13.66,2022:15.04,2023:16.00,2024:16.48,2025:17.23,
};

/** BLS CPI-U all items, annual average index (1982-84=100). */
export const CPI_ANNUAL:Readonly<Record<number,number>>={
  2019:255.657,2020:258.811,2021:270.970,2022:292.655,2023:304.702,2024:313.689,2025:321.943,
};

/** EIA Table 5.3, residential, year to date through October and the October month itself, cents per kWh. */
export const RESIDENTIAL_LATEST={
  month:"October",
  yearToDate:{2025:17.21,2026:18.22},
  monthly:{2025:17.95,2026:18.64},
} as const;

/** EIA's forecast of the US residential price, cents per kWh, as printed in the release's summary table. */
export const PRICE_FORECAST={
  2026:18.2,2027:18.7,
  /** The release's own explanation, verbatim. */
  why:"Increases in inflation-adjusted prices nationally in recent years reflect increases in the cost of transmission and distribution, along with a variety of other factors that vary by region",
} as const;

/** EIA Table 5.6.B, residential, year to date through October: [2026, 2025], cents per kWh. 50 states and DC. */
export const STATE_YEAR_TO_DATE:Readonly<Record<string,readonly [number,number]>>={
  "Alabama":[16.55,16.10],"Alaska":[27.48,26.21],"Arizona":[15.32,15.22],"Arkansas":[13.85,12.89],
  "California":[32.40,31.43],"Colorado":[16.93,15.63],"Connecticut":[27.27,30.03],"Delaware":[18.21,17.02],
  "District of Columbia":[25.09,21.63],"Florida":[15.26,15.18],"Georgia":[15.54,14.88],"Hawaii":[46.97,40.29],
  "Idaho":[13.15,11.79],"Illinois":[19.28,17.69],"Indiana":[17.13,15.90],"Iowa":[14.58,13.77],
  "Kansas":[15.34,14.41],"Kentucky":[14.12,13.10],"Louisiana":[13.30,12.50],"Maine":[30.34,27.43],
  "Maryland":[21.40,19.36],"Massachusetts":[30.33,30.31],"Michigan":[21.95,20.09],"Minnesota":[16.48,15.94],
  "Mississippi":[15.01,13.93],"Missouri":[14.41,13.49],"Montana":[14.35,13.04],"Nebraska":[13.08,12.14],
  "Nevada":[13.38,13.17],"New Hampshire":[27.28,24.06],"New Jersey":[24.09,22.42],"New Mexico":[15.59,14.84],
  "New York":[29.12,26.28],"North Carolina":[15.14,14.01],"North Dakota":[12.68,11.92],"Ohio":[18.91,16.80],
  "Oklahoma":[14.06,13.27],"Oregon":[15.56,15.50],"Pennsylvania":[21.31,19.12],"Rhode Island":[29.54,29.19],
  "South Carolina":[16.05,15.09],"South Dakota":[14.83,13.39],"Tennessee":[13.68,13.23],"Texas":[16.03,15.33],
  "Utah":[13.18,13.02],"Vermont":[24.17,22.62],"Virginia":[17.09,15.23],"Washington":[14.52,13.08],
  "West Virginia":[15.72,15.48],"Wisconsin":[19.08,18.10],"Wyoming":[14.22,13.38],
};

/** States and DC in the PJM grid region, wholly or partly, as PJM lists its footprint. Used only to mark rows. */
export const PJM_STATES:ReadonlySet<string>=new Set([
  "Delaware","District of Columbia","Illinois","Indiana","Kentucky","Maryland","Michigan","New Jersey",
  "North Carolina","Ohio","Pennsylvania","Tennessee","Virginia","West Virginia",
]);

export const percentChange=(now:number,before:number)=>(now/before-1)*100;

export interface IndexPoint{year:number;electricity:number;inflation:number;cents:number;
  /** Change on the year before, percent; null for the first year. */
  electricityYoY:number|null;inflationYoY:number|null}
/** Both series as an index, base year = 100, so they share one axis. */
export function priceVsInflation(prices=RESIDENTIAL_ANNUAL,cpi=CPI_ANNUAL):IndexPoint[]{
  const years=Object.keys(prices).map(Number).filter((year)=>year in cpi).sort((a,b)=>a-b);
  if(years.length===0)return [];
  const base=years[0];
  return years.map((year,i)=>{const prior=years[i-1];return {year,cents:prices[year],
    electricity:(prices[year]/prices[base])*100,
    inflation:(cpi[year]/cpi[base])*100,
    electricityYoY:prior===undefined?null:percentChange(prices[year],prices[prior]),
    inflationYoY:prior===undefined?null:percentChange(cpi[year],cpi[prior])};});
}

export interface PriceSummary{
  firstYear:number;lastYear:number;
  /** Nominal change over the span, percent. */
  electricityChange:number;inflationChange:number;
  /** Change after inflation, percent. */
  realChange:number;
  yearToDate:{now:number;before:number;change:number};
  month:{name:string;now:number;before:number;change:number};
}
export function priceSummary(points=priceVsInflation()):PriceSummary{
  const first=points[0],last=points.at(-1)!;
  const ytd=RESIDENTIAL_LATEST.yearToDate,month=RESIDENTIAL_LATEST.monthly;
  return {
    firstYear:first.year,lastYear:last.year,
    electricityChange:last.electricity-100,inflationChange:last.inflation-100,
    realChange:(last.electricity/last.inflation-1)*100,
    yearToDate:{now:ytd[2026],before:ytd[2025],change:percentChange(ytd[2026],ytd[2025])},
    month:{name:RESIDENTIAL_LATEST.month,now:month[2026],before:month[2025],change:percentChange(month[2026],month[2025])},
  };
}

export interface StateChange{state:string;now:number;before:number;change:number;pjm:boolean}
/** Every state, largest year-to-date rise first. */
export function stateChanges(data=STATE_YEAR_TO_DATE):StateChange[]{
  return Object.entries(data).map(([state,[now,before]])=>({state,now,before,change:percentChange(now,before),pjm:PJM_STATES.has(state)}))
    .sort((a,b)=>b.change-a.change||a.state.localeCompare(b.state));
}

/** True once EIA's next scheduled release date has passed, so the page can say a newer table is out. */
export const isPastNextRelease=(now:Date,next:string)=>now.toISOString().slice(0,10)>=next;
