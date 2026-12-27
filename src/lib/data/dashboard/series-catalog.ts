// Which official series feed which cards on the Economy, AI and Energy pages, and how each is read.
import {indexLevel,percentLevel,thousandsAsMillions,thousandsLevel,usd,type SeriesSpec} from "./series-metrics";

type Spec=SeriesSpec&{symbol:string};
const fred=(symbol:string)=>`FRED ${symbol}`;
const one=(value:number)=>value.toFixed(1).replace(/\.0$/,"");

/** Economy cards that replace former sample values; ids match the cards' places in the economy groups. */
export const ECONOMY_SPECS:(Spec&{group:string})[]=[
  {group:"Inflation",symbol:"T5YIE",id:"breakeven",label:"5Y Breakeven",source:fred("T5YIE"),frequency:"daily",kind:"level",format:percentLevel,change:{periods:21,unit:"bp",label:"1M"},upIsGood:null,words:["Rising","Falling"],context:"The inflation rate bond prices imply for the next five years."},
  {group:"Labor",symbol:"JTSJOL",id:"jolts",label:"Job Openings",source:fred("JTSJOL"),frequency:"monthly",kind:"level",format:thousandsAsMillions,change:{periods:3,unit:"pct",label:"3M"},upIsGood:true,words:["Rising","Cooling"]},
  {group:"Growth",symbol:"GDPC1",id:"gdp",label:"Real GDP",source:fred("GDPC1"),frequency:"quarterly",kind:"annualized-qoq",upIsGood:true,words:["Expanding","Contracting"]},
  {group:"Growth",symbol:"GACDFSA066MSFRBPHI",id:"philly",label:"Philadelphia Fed factory activity",source:fred("GACDFSA066MSFRBPHI"),frequency:"monthly",kind:"level",format:(v)=>`${v>=0?"+":""}${one(v)}`,change:{periods:1,unit:"abs",label:"1M"},upIsGood:true,words:["Improving","Weakening"],context:"Survey of manufacturers: above zero means more report growth than decline."},
  {group:"Growth",symbol:"INDPRO",id:"industrial",label:"Industrial Production",source:fred("INDPRO"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (2022 = 100)`,upIsGood:true,words:["Growing","Shrinking"]},
  {group:"Consumer",symbol:"PCEC96",id:"spending",label:"Real Spending",source:fred("PCEC96"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${usd(v)} a year`,upIsGood:true,words:["Growing","Shrinking"],context:"Consumer spending after inflation (chained 2017 dollars, annual rate)."},
  {group:"Consumer",symbol:"UMCSENT",id:"sentiment",label:"Consumer Sentiment",source:fred("UMCSENT"),frequency:"monthly",kind:"level",format:indexLevel,change:{periods:1,unit:"abs",label:"1M"},upIsGood:true,words:["Improving","Weakening"],context:"University of Michigan survey; 1966 = 100."},
  {group:"Consumer",symbol:"DRCCLACBS",id:"delinquency",label:"Credit Card Delinquency",source:fred("DRCCLACBS"),frequency:"quarterly",kind:"level",format:percentLevel,change:{periods:4,unit:"pp",label:"1Y"},upIsGood:false,words:["Rising","Falling"],context:"Share of credit card balances 30+ days past due at US banks."},
];

/** The AI economy section: chips, hosting and software from official statistics. */
export const AI_SPECS:Spec[]=[
  {symbol:"IPG3344S",id:"chip-output",label:"Chip and electronics production",source:fred("IPG3344S"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (2022 = 100)`,upIsGood:true,words:["Growing","Shrinking"],context:"US output of semiconductors and other components."},
  {symbol:"PCU33443344",id:"chip-prices",label:"Chip factory prices",source:fred("PCU33443344"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (Dec 1984 = 100)`,upIsGood:null,words:["Rising","Falling"],context:"Producer prices for semiconductors and components."},
  {symbol:"A34SNO",id:"electronics-orders",label:"New orders: computers and electronics",source:fred("A34SNO"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${usd(v/1000)} a month`,upIsGood:true,words:["Growing","Shrinking"]},
  {symbol:"PCU518210518210",id:"hosting-prices",label:"Data-centre and hosting prices",source:fred("PCU518210518210"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (Dec 2000 = 100)`,upIsGood:null,words:["Rising","Falling"],context:"Producer prices for computing infrastructure, data processing and web hosting."},
  {symbol:"CES5051800001",id:"hosting-jobs",label:"Data-centre and hosting jobs",source:fred("CES5051800001"),frequency:"monthly",kind:"level",format:thousandsLevel,change:{periods:12,unit:"pct",label:"1Y"},upIsGood:true,words:["Hiring","Shedding jobs"],context:"US employees at computing infrastructure, data processing and hosting firms."},
  {symbol:"B985RC1Q027SBEA",id:"software-investment",label:"Business software investment",source:fred("B985RC1Q027SBEA"),frequency:"quarterly",kind:"growth",levelFormat:(v)=>`${usd(v)} a year`,upIsGood:true,words:["Growing","Shrinking"],context:"US private spending on software, annual rate."},
];

/** The power section of the Energy page. */
export const POWER_SPECS:Spec[]=[
  {symbol:"APU000072610",id:"power-price",label:"Home electricity price",source:fred("APU000072610"),frequency:"monthly",kind:"level",format:(v)=>`${one(v*100)}¢/kWh`,change:{periods:12,unit:"pct",label:"1Y"},upIsGood:false,words:["Rising","Falling"],context:"US city average price per kilowatt-hour."},
  {symbol:"CUSR0000SEHF01",id:"power-cpi",label:"Electricity in the CPI",source:fred("CUSR0000SEHF01"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (1982–84 = 100)`,upIsGood:false,words:["Rising","Falling"]},
  {symbol:"DHHNGSP",id:"natural-gas",label:"Henry Hub natural gas",source:fred("DHHNGSP"),frequency:"daily",kind:"level",format:(v)=>`$${v.toFixed(2)}`,change:{periods:21,unit:"pct",label:"1M"},upIsGood:null,words:["Rising","Falling"],context:"Spot price per million BTU. Gas plants set much of the US power price."},
  {symbol:"IPG2211S",id:"power-output",label:"Power generation and delivery",source:fred("IPG2211S"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (2022 = 100)`,upIsGood:null,words:["Growing","Shrinking"],context:"Output of US electric utilities."},
];

/** The Energy page's pillars: what electricity costs, the fuels that make it, the grid that carries it, what the grid
 *  is built from, and the AI demand pulling on all of it. Each card is one official series, read as stored. */
const dollars=(digits:number)=>(v:number)=>`$${v.toLocaleString("en-US",{minimumFractionDigits:digits,maximumFractionDigits:digits})}`;
export const ENERGY_PRICE_SPECS:Spec[]=[
  POWER_SPECS.find((spec)=>spec.id==="power-price")!,
  {...POWER_SPECS.find((spec)=>spec.id==="power-cpi")!,label:"Household electricity in the CPI",context:"The electricity part of the consumer price index: what households pay, compared with a year ago."},
  {symbol:"WPU0542",id:"power-commercial",label:"Commercial electricity prices",source:fred("WPU0542"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (1982 = 100)`,upIsGood:false,words:["Rising","Falling"],context:"Producer prices for power sold to businesses, the rate many data centres and offices pay."},
  {symbol:"WPU0543",id:"power-industrial",label:"Industrial electricity prices",source:fred("WPU0543"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (1982 = 100)`,upIsGood:false,words:["Rising","Falling"],context:"Producer prices for power sold to industry, where the largest users buy."},
  {symbol:"PCU221122221122",id:"power-distribution",label:"Power delivery prices",source:fred("PCU221122221122"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (Dec 2003 = 100)`,upIsGood:false,words:["Rising","Falling"],context:"Producer prices of electric power distribution: the cost of getting power from the grid to the customer."},
];
export const ENERGY_FUEL_SPECS:Spec[]=[
  POWER_SPECS.find((spec)=>spec.id==="natural-gas")!,
  {symbol:"PNGASEUUSDM",id:"gas-eu",label:"European natural gas",source:fred("PNGASEUUSDM"),frequency:"monthly",kind:"level",format:dollars(2),change:{periods:12,unit:"pct",label:"1Y"},upIsGood:null,words:["Rising","Falling"],context:"Benchmark price per million BTU in Europe, a guide to power costs for data centres there."},
  {symbol:"DCOILWTICO",id:"oil-wti",label:"Crude oil (WTI)",source:fred("DCOILWTICO"),frequency:"daily",kind:"level",format:dollars(2),change:{periods:21,unit:"pct",label:"1M"},upIsGood:null,words:["Rising","Falling"],context:"Price per barrel at Cushing, Oklahoma."},
  {symbol:"PCOALAUUSDM",id:"coal",label:"Coal",source:fred("PCOALAUUSDM"),frequency:"monthly",kind:"level",format:dollars(0),change:{periods:12,unit:"pct",label:"1Y"},upIsGood:null,words:["Rising","Falling"],context:"Australian thermal coal per metric ton, the global benchmark for coal-fired power."},
  {symbol:"PURANUSDM",id:"uranium",label:"Uranium",source:fred("PURANUSDM"),frequency:"monthly",kind:"level",format:dollars(2),change:{periods:12,unit:"pct",label:"1Y"},upIsGood:null,words:["Rising","Falling"],context:"Price per pound of uranium oxide, the fuel for nuclear plants, including the ones tech companies are contracting."},
];
export const ENERGY_GRID_SPECS:Spec[]=[
  POWER_SPECS.find((spec)=>spec.id==="power-output")!,
  {symbol:"CAPUTLG2211S",id:"power-capacity",label:"Grid capacity in use",source:fred("CAPUTLG2211S"),frequency:"monthly",kind:"level",format:percentLevel,change:{periods:12,unit:"pp",label:"1Y"},upIsGood:null,words:["Rising","Falling"],context:"Share of US power generation and delivery capacity in use. The higher it is, the less spare capacity there is for new demand."},
  {symbol:"TLPWRCONS",id:"power-construction",label:"Power construction spending",source:fred("TLPWRCONS"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${usd(v/1000)} a year`,upIsGood:true,words:["Growing","Shrinking"],context:"Spending on building power plants and grid, public and private, at an annual rate."},
  {symbol:"PRPWRCONS",id:"power-construction-private",label:"Private power construction",source:fred("PRPWRCONS"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${usd(v/1000)} a year`,upIsGood:true,words:["Growing","Shrinking"],context:"The private part of power construction, where utilities and developers build for new demand."},
  {symbol:"CES4422000001",id:"utility-jobs",label:"Utility jobs",source:fred("CES4422000001"),frequency:"monthly",kind:"level",format:thousandsLevel,change:{periods:12,unit:"pct",label:"1Y"},upIsGood:true,words:["Hiring","Shedding jobs"],context:"People employed by US electric, gas and water utilities."},
];
export const ENERGY_MATERIAL_SPECS:Spec[]=[
  {symbol:"PCU335311335311",id:"transformers",label:"Transformer prices",source:fred("PCU335311335311"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (Jun 1981 = 100)`,upIsGood:false,words:["Rising","Falling"],context:"Producer prices of power and distribution transformers, which every new data centre and grid connection needs."},
  {symbol:"PCU3353133531",id:"electrical-equipment",label:"Electrical equipment prices",source:fred("PCU3353133531"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (Dec 2003 = 100)`,upIsGood:false,words:["Rising","Falling"],context:"Producer prices of switchgear, motors, generators and other electrical equipment."},
  {symbol:"PCOPPUSDM",id:"copper",label:"Copper",source:fred("PCOPPUSDM"),frequency:"monthly",kind:"level",format:dollars(0),change:{periods:12,unit:"pct",label:"1Y"},upIsGood:null,words:["Rising","Falling"],context:"Price per metric ton. Copper carries power in cables, transformers and data centres."},
  {symbol:"PALUMUSDM",id:"aluminium",label:"Aluminium",source:fred("PALUMUSDM"),frequency:"monthly",kind:"level",format:dollars(0),change:{periods:12,unit:"pct",label:"1Y"},upIsGood:null,words:["Rising","Falling"],context:"Price per metric ton, used in power lines and data-centre buildings."},
  {symbol:"WPU1017",id:"steel",label:"Steel mill prices",source:fred("WPU1017"),frequency:"monthly",kind:"growth",levelFormat:(v)=>`${one(v)} (1982 = 100)`,upIsGood:false,words:["Rising","Falling"],context:"Producer prices of steel mill products, used in towers, turbines and plant construction."},
];
/** The demand side: AI's spending and build-out, from AI_SPECS. Big Tech capital spending joins it on the page. */
export const ENERGY_DEMAND_SPECS:Spec[]=["hosting-jobs","hosting-prices","chip-output"].map((id)=>AI_SPECS.find((spec)=>spec.id===id)!);

/** Economy pillar 07, "Money and liquidity": the Fed's balance sheet and the money supply (formerly /liquidity). */
export const MONEY_SPECS:Spec[]=[
  {symbol:"M2SL",id:"m2",label:"M2 money supply",source:fred("M2SL"),frequency:"monthly",kind:"growth",levelFormat:usd,upIsGood:null,words:["Growing","Shrinking"],context:"Cash, checking and savings deposits and money-market funds held by the public."},
  {symbol:"WALCL",id:"walcl",label:"Fed balance sheet",source:fred("WALCL"),frequency:"weekly",kind:"level",format:(v)=>usd(v/1000),change:{periods:13,unit:"pct",label:"3M"},upIsGood:null,words:["Expanding","Shrinking"],context:"Total assets of the Federal Reserve, Wednesday level."},
  {symbol:"RRPONTSYD",id:"rrp",label:"Overnight reverse repo",source:fred("RRPONTSYD"),frequency:"daily",kind:"level",format:usd,change:{periods:21,unit:"abs",label:"1M",absFormat:usd},upIsGood:null,words:["Rising","Falling"],context:"Cash money-market funds park at the Fed overnight; a falling balance releases it into markets."},
  {symbol:"WTREGEN",id:"tga",label:"Treasury cash account",source:fred("WTREGEN"),frequency:"weekly",kind:"level",format:(v)=>usd(v/1000),change:{periods:4,unit:"abs",label:"1M",absFormat:(v)=>usd(v/1000)},upIsGood:null,words:["Rising","Falling"],context:"The government's account at the Fed; a rising balance drains cash from banks."},
];

/** Economy pillar 08, "Housing" (formerly /housing). */
export const HOUSING_SPECS:Spec[]=[
  {symbol:"MORTGAGE30US",id:"mortgage30",label:"30-year mortgage rate",source:fred("MORTGAGE30US"),frequency:"weekly",kind:"level",format:percentLevel,change:{periods:13,unit:"bp",label:"3M"},upIsGood:false,words:["Rising","Falling"],context:"Freddie Mac weekly survey average for a 30-year fixed loan."},
  {symbol:"HOUST",id:"starts",label:"Housing starts",source:fred("HOUST"),frequency:"monthly",kind:"level",format:thousandsAsMillions,change:{periods:3,unit:"pct",label:"3M"},upIsGood:true,words:["Rising","Falling"],context:"New homes begun, at an annual rate."},
  {symbol:"PERMIT",id:"permits",label:"Building permits",source:fred("PERMIT"),frequency:"monthly",kind:"level",format:thousandsAsMillions,change:{periods:3,unit:"pct",label:"3M"},upIsGood:true,words:["Rising","Falling"],context:"Permits for new homes, at an annual rate; they lead starts by a month or two."},
];

/** Economy pillar 06, "AI in the economy". Each card says what it would show if AI were reaching the wider economy;
 *  none of them claims that it is. Three series are shared with the AI capital and Energy pages. */
export const AI_ECONOMY_SPECS:Spec[]=[
  {symbol:"PRS85006092",id:"productivity",label:"Labor productivity growth",source:fred("PRS85006092"),frequency:"quarterly",kind:"level",format:(v)=>`${v>=0?"+":""}${one(v)}%`,change:{periods:1,unit:"pp",label:"vs prior quarter"},upIsGood:true,words:["Rising","Falling"],context:"Output per hour in the nonfarm business sector, at an annual rate. If AI were raising what each worker produces, this would rise and stay higher for several quarters."},
  {symbol:"USINFO",id:"info-jobs",label:"Information-sector jobs",source:fred("USINFO"),frequency:"monthly",kind:"level",format:thousandsAsMillions,change:{periods:12,unit:"pct",label:"1Y"},upIsGood:true,words:["Hiring","Shedding jobs"],context:"Publishing, software, telecoms and data services. AI that replaced this work would show as falling jobs while output held up."},
  {symbol:"CES6054150001",id:"design-jobs",label:"Computer systems design jobs",source:fred("CES6054150001"),frequency:"monthly",kind:"level",format:thousandsAsMillions,change:{periods:12,unit:"pct",label:"1Y"},upIsGood:true,words:["Hiring","Shedding jobs"],context:"IT services and custom software firms: among the first jobs AI coding tools could reach."},
  {...AI_SPECS.find((spec)=>spec.id==="hosting-jobs")!,context:"Data-centre and hosting payrolls. An AI buildout that reached the economy would keep these rising."},
  {...POWER_SPECS.find((spec)=>spec.id==="power-cpi")!,label:"Electricity prices for households",context:"The electricity part of the consumer price index. Data-centre power demand reaching households would show here first."},
];
