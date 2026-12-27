// Which tracked entities have shares on a public market, and which company a person, model or product belongs to.
// Tickers and CIKs are as listed in the SEC's own ticker file (https://www.sec.gov/files/company_tickers.json,
// checked 2026-12-27). Kept free of imports: scripts/fetch-entity-financials.ts loads this file directly with Node.

export interface Listing{ticker:string;cik:string;company:string}

export const TICKERS_CHECKED_AT="2026-12-27";
export const TICKERS_SOURCE_URL="https://www.sec.gov/files/company_tickers.json";

/** Listed companies, keyed by ticker. */
export const LISTINGS:Record<string,Listing>={
  AAPL:{ticker:"AAPL",cik:"0000320193",company:"Apple"},
  ADBE:{ticker:"ADBE",cik:"0000796343",company:"Adobe"},
  AMZN:{ticker:"AMZN",cik:"0001018724",company:"Amazon"},
  ANT:{ticker:"ANT",cik:"0002130357",company:"Anthropic"},
  BABA:{ticker:"BABA",cik:"0001577552",company:"Alibaba"},
  COIN:{ticker:"COIN",cik:"0001679788",company:"Coinbase"},
  FRVO:{ticker:"FRVO",cik:"0001853868",company:"Fervo Energy"},
  GOOGL:{ticker:"GOOGL",cik:"0001652044",company:"Alphabet"},
  META:{ticker:"META",cik:"0001326801",company:"Meta"},
  MSFT:{ticker:"MSFT",cik:"0000789019",company:"Microsoft"},
  NET:{ticker:"NET",cik:"0001477333",company:"Cloudflare"},
  NVDA:{ticker:"NVDA",cik:"0001045810",company:"Nvidia"},
  OKLO:{ticker:"OKLO",cik:"0001849056",company:"Oklo"},
  ORCL:{ticker:"ORCL",cik:"0001341439",company:"Oracle"},
  SMR:{ticker:"SMR",cik:"0001822966",company:"NuScale"},
  SPCX:{ticker:"SPCX",cik:"0001181412",company:"SpaceX"},
  TSLA:{ticker:"TSLA",cik:"0001318605",company:"Tesla"},
};

/** How an entity relates to a listed company: it is the company, belongs to it, or (a person) runs it. */
export type ListingRelation="self"|"parent"|"leads";

/** Entity slug → ticker. "self": the entity is the listed company. */
const SELF:Record<string,string>={
  apple:"AAPL",amazon:"AMZN",anthropic:"ANT",alibaba:"BABA",coinbase:"COIN",fervo:"FRVO",google:"GOOGL",meta:"META",
  microsoft:"MSFT",cloudflare:"NET",nvidia:"NVDA",oklo:"OKLO",oracle:"ORCL",nuscale:"SMR",spacex:"SPCX",tesla:"TSLA",
};
/** Models and products made by a listed company. */
const PARENT:Record<string,string>={
  claude:"ANT",gemini:"GOOGL",waymo:"GOOGL",llama:"META",muse:"META",qwen:"BABA",optimus:"TSLA","tesla-fsd":"TSLA",
  "adobe-firefly":"ADBE",grok:"SPCX",
};
/** People, the listed company each leads, and their role there (as each person's Wikipedia summary on the Tracker states it, checked 2026-12-27). */
const LEADS:Record<string,{ticker:string;role:string}>={
  "elon-musk":{ticker:"SPCX",role:"chief executive"},
  "jeff-bezos":{ticker:"AMZN",role:"founder and executive chair"},
  "mark-zuckerberg":{ticker:"META",role:"chief executive"},
  "sundar-pichai":{ticker:"GOOGL",role:"chief executive"},
  "dario-amodei":{ticker:"ANT",role:"chief executive"},
  "jensen-huang":{ticker:"NVDA",role:"chief executive"},
  "satya-nadella":{ticker:"MSFT",role:"chief executive"},
};

export interface EntityListing{listing:Listing;relation:ListingRelation;role?:string}
export function listingFor(slug:string):EntityListing|null{
  const pick=(ticker:string|undefined,relation:ListingRelation,role?:string)=>ticker&&LISTINGS[ticker]?{listing:LISTINGS[ticker],relation,...(role?{role}:{})}:null;
  return pick(SELF[slug],"self")??pick(PARENT[slug],"parent")??pick(LEADS[slug]?.ticker,"leads",LEADS[slug]?.role);
}

/** Entities whose own price is a crypto asset's, keyed by entity slug → Coin Metrics asset id. */
export const CRYPTO_ASSETS:Record<string,{asset:string;name:string}>={
  bitcoin:{asset:"btc",name:"Bitcoin"},
  ethereum:{asset:"eth",name:"Ether"},
};
