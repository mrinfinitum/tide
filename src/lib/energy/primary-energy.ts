// All the energy the US uses, not just electricity: primary energy consumption by source, and what the transportation
// sector runs on, from a stored, dated copy of EIA's Monthly Energy Review (annual totals as published, quadrillion Btu).
// Pure: the Energy page's all-energy chart shows exactly what primaryEnergyView returns.
//
// Method, from EIA: fuels are counted by the heat they contain. Wind, solar, hydro and geothermal have no fuel, so EIA
// counts them at the electricity they produce (3,412 Btu per kilowatthour). A fuel-burning power plant loses much of its
// fuel's heat before it becomes electricity, so this method makes wind and solar look smaller here than in the
// electricity mix. The parts use the same keys, order and colours as the electricity mix (lib/energy/electricity-mix.ts).

export const PRIMARY_ENERGY_SOURCE={
  title:"Monthly Energy Review, Tables 1.3 and 2.5",
  publisher:"US Energy Information Administration",
  consumptionUrl:"https://www.eia.gov/totalenergy/data/browser/index.php?tbl=T01.03",
  transportUrl:"https://www.eia.gov/totalenergy/data/browser/index.php?tbl=T02.05",
  methodUrl:"https://www.eia.gov/totalenergy/data/monthly/pdf/mer_a_doc.pdf",
  /** The newest month in the tables when they were retrieved. */
  dataThrough:"2026-09",
  retrievedAt:"2026-12-27",
} as const;

export const PRIMARY_SOURCES=["coal","gas","oil","nuclear","hydro","wind","solar","biomass","geothermal"] as const;
export type PrimarySource=(typeof PRIMARY_SOURCES)[number];

interface PrimaryYear{
  /** Consumption by source, quadrillion Btu. Oil is EIA's petroleum excluding biofuels; biofuels are in biomass. */
  bySource:Record<PrimarySource,number>;
  /** EIA's total primary energy consumption. It also counts net imports of coal coke and electricity, under 0.1%. */
  total:number;
  /** What the transportation sector consumed, quadrillion Btu. */
  transport:{oil:number;gas:number;biomass:number;total:number};
}

/** US annual totals (EIA series CLTCBUS, NNTCBUS, PMTCBUS, NUETBUS, HVTCBUS, WYTCBUS, SOTCBUS, BMTCBUS, GETCBUS, TETCBUS;
 *  transport PMACBUS, NGACBUS, REACBUS, TXACBUS). */
export const PRIMARY_ENERGY:Record<number,PrimaryYear>={
  2024:{
    bySource:{coal:7.912213,gas:34.198539,oil:35.58994,nuclear:8.165019,hydro:0.828761,wind:1.541898,solar:1.137933,biomass:5.101241,geothermal:0.116069},
    total:94.601535,
    transport:{oil:24.958946,gas:1.412568,biomass:1.909086,total:28.2806},
  },
  2025:{
    bySource:{coal:8.652202,gas:35.071277,oil:36.115218,nuclear:8.200934,hydro:0.823324,wind:1.574899,solar:1.453042,biomass:4.839831,geothermal:0.116821},
    total:96.873023,
    transport:{oil:25.181231,gas:1.573284,biomass:1.682777,total:28.437292},
  },
};

export const PRIMARY_PARTS=[
  {key:"coal",label:"Coal",hue:"hue-2",shade:null,of:["coal"]},
  {key:"gas",label:"Natural gas",hue:"hue-3",shade:null,of:["gas"]},
  {key:"oil",label:"Oil",hue:null,shade:0.8,of:["oil"]},
  {key:"nuclear",label:"Nuclear",hue:"hue-4",shade:null,of:["nuclear"]},
  {key:"hydro",label:"Hydro",hue:"hue-1",shade:null,of:["hydro"]},
  {key:"wind",label:"Wind",hue:"hue-5",shade:null,of:["wind"]},
  {key:"solar",label:"Solar",hue:"hue-6",shade:null,of:["solar"]},
  {key:"other",label:"Bio & other",hue:null,shade:0.4,of:["biomass","geothermal"]},
] as const satisfies readonly {key:string;label:string;hue:string|null;shade:number|null;of:readonly PrimarySource[]}[];

export interface PrimaryPart{key:string;label:string;hue:string|null;shade:number|null;share:number;quads:number;change:number|null}
export interface PrimaryEnergyView{
  year:number;totalQuads:number;parts:PrimaryPart[];
  fossil:number;lowCarbon:number;
  /** Share of all US oil that the transportation sector burns. */
  oilToTransport:number;
  /** Share of the transportation sector's energy that is oil. */
  transportFromOil:number;
}

const sum=(year:PrimaryYear,keys:readonly PrimarySource[])=>keys.reduce((total,key)=>total+year.bySource[key],0);
const pct=(part:number,whole:number)=>(part/whole)*100;

/** The newest year: each part's share of total primary energy, its change in points on the year before, and the
 *  two transport shares. */
export function primaryEnergyView(data=PRIMARY_ENERGY):PrimaryEnergyView{
  const years=Object.keys(data).map(Number).sort((a,b)=>a-b);
  const year=years.at(-1)!;
  const now=data[year];
  const before=years.length>1?data[years.at(-2)!]:null;
  const parts=PRIMARY_PARTS.map((part)=>{const share=pct(sum(now,part.of),now.total);return {
    key:part.key,label:part.label,hue:part.hue,shade:part.shade,share,quads:sum(now,part.of),
    change:before?share-pct(sum(before,part.of),before.total):null,
  };});
  return {
    year,totalQuads:now.total,parts,
    fossil:pct(sum(now,["coal","gas","oil"]),now.total),
    lowCarbon:pct(sum(now,["nuclear","hydro","wind","solar","biomass","geothermal"]),now.total),
    oilToTransport:pct(now.transport.oil,now.bySource.oil),
    transportFromOil:pct(now.transport.oil,now.transport.total),
  };
}
