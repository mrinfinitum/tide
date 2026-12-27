// Where electricity comes from: each source's share of generation, for the world and the United States, from a
// stored, dated copy of a published dataset (values as published, rounded to 0.01 points). Pure: the Energy page's
// mix chart shows exactly what mixView returns. Natural gas and oil (petroleum) are separate fossil fuels and get separate
// parts. Bioenergy and other renewables (geothermal, tidal) are folded into "Other". The six named hues go to the six
// largest sources; oil and Other are drawn in neutral shades.

export const ELECTRICITY_MIX_SOURCE={
  title:"Share of electricity production by source",
  publisher:"Our World in Data",
  citation:"Ember (2026) and other sources, with major processing by Our World in Data",
  url:"https://ourworldindata.org/grapher/share-elec-by-source",
  license:"CC BY 4.0",
  publishedAt:"2026-06-30",
  retrievedAt:"2026-12-27",
  nextUpdate:"2027-06-30",
} as const;

export const MIX_SOURCES=["coal","gas","nuclear","hydro","wind","solar","oil","bioenergy","otherRenewables"] as const;
export type MixSource=(typeof MIX_SOURCES)[number];
type Shares=Record<MixSource,number>;

/** Percent of electricity generated, by region and year. */
export const ELECTRICITY_MIX:Record<"world"|"us",Record<number,Shares>>={
  world:{
    2024:{coal:34.07,gas:22.25,nuclear:8.98,hydro:14.33,wind:8.11,solar:6.93,oil:2.76,bioenergy:2.27,otherRenewables:0.29},
    2025:{coal:32.96,gas:21.78,nuclear:8.85,hydro:13.96,wind:8.54,solar:8.75,oil:2.65,bioenergy:2.24,otherRenewables:0.28},
  },
  us:{
    2024:{coal:14.85,gas:42.58,nuclear:17.81,hydro:5.40,wind:10.29,solar:6.92,oil:0.69,bioenergy:1.06,otherRenewables:0.40},
    2025:{coal:16.31,gas:39.99,nuclear:17.36,hydro:5.35,wind:10.27,solar:8.60,oil:0.70,bioenergy:1.02,otherRenewables:0.39},
  },
};

export const REGION_NAMES={world:"World",us:"United States"} as const;

/** The parts the chart draws, in a fixed order (fossil, then nuclear, then renewables), each with a hue or, for the two
 *  small parts, a neutral shade (an opacity of the text colour). */
export const MIX_PARTS=[
  {key:"coal",label:"Coal",hue:"hue-2",shade:null,kind:"fossil",of:["coal"]},
  {key:"gas",label:"Natural gas",hue:"hue-3",shade:null,kind:"fossil",of:["gas"]},
  {key:"oil",label:"Oil",hue:null,shade:0.8,kind:"fossil",of:["oil"]},
  {key:"nuclear",label:"Nuclear",hue:"hue-4",shade:null,kind:"low-carbon",of:["nuclear"]},
  {key:"hydro",label:"Hydro",hue:"hue-1",shade:null,kind:"low-carbon",of:["hydro"]},
  {key:"wind",label:"Wind",hue:"hue-5",shade:null,kind:"low-carbon",of:["wind"]},
  {key:"solar",label:"Solar",hue:"hue-6",shade:null,kind:"low-carbon",of:["solar"]},
  {key:"other",label:"Other",hue:null,shade:0.4,kind:"low-carbon",of:["bioenergy","otherRenewables"]},
] as const satisfies readonly {key:string;label:string;hue:string|null;shade:number|null;kind:string;of:readonly MixSource[]}[];

export interface MixPart{key:string;label:string;hue:string|null;shade:number|null;share:number;change:number|null}
export interface MixView{
  region:keyof typeof REGION_NAMES;name:string;year:number;
  parts:MixPart[];
  /** Nuclear plus every renewable source, and coal, gas and oil. */
  lowCarbon:number;fossil:number;
  /** The part that grew most in points since the year before. */
  fastest:MixPart|null;
}

const sum=(shares:Shares,keys:readonly MixSource[])=>keys.reduce((total,key)=>total+shares[key],0);

/** One region's newest mix, with each part's change in percentage points on the year before. */
export function mixView(region:keyof typeof REGION_NAMES,data=ELECTRICITY_MIX):MixView{
  const years=Object.keys(data[region]).map(Number).sort((a,b)=>a-b);
  const year=years.at(-1)!;
  const now=data[region][year];
  const before=years.length>1?data[region][years.at(-2)!]:null;
  const parts=MIX_PARTS.map((part)=>({key:part.key,label:part.label,hue:part.hue,shade:part.shade,share:sum(now,part.of),change:before?sum(now,part.of)-sum(before,part.of):null}));
  const growing=parts.filter((part)=>part.change!==null&&part.change>0&&part.key!=="other");
  return {
    region,name:REGION_NAMES[region],year,parts,
    lowCarbon:sum(now,["nuclear","hydro","wind","solar","bioenergy","otherRenewables"]),
    fossil:sum(now,["coal","gas","oil"]),
    fastest:growing.toSorted((a,b)=>b.change!-a.change!)[0]??null,
  };
}
