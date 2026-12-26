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
