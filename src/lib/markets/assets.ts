// The coins and stocks a visitor can add to a Prices tracker. Coins come from a fixed list, because each needs a
// Coinbase product for its live price and a Coin Metrics id for its daily history. Stocks are any US ticker the
// visitor types; a ticker the provider does not know simply shows "no quote". Pure, so parsing is unit-tested.

export type AssetKind="coin"|"stock";
export interface Asset{kind:AssetKind;code:string}

export interface Coin{
  /** Coin Metrics community asset id, also the code stored in the tracker. */
  id:string;
  symbol:string;
  name:string;
  /** Coinbase Exchange product for the live price. */
  product:string;
}

export const COINS:readonly Coin[]=[
  {id:"btc",symbol:"BTC",name:"Bitcoin",product:"BTC-USD"},
  {id:"eth",symbol:"ETH",name:"Ethereum",product:"ETH-USD"},
  {id:"sol",symbol:"SOL",name:"Solana",product:"SOL-USD"},
  {id:"xrp",symbol:"XRP",name:"XRP",product:"XRP-USD"},
  {id:"ada",symbol:"ADA",name:"Cardano",product:"ADA-USD"},
  {id:"doge",symbol:"DOGE",name:"Dogecoin",product:"DOGE-USD"},
  {id:"link",symbol:"LINK",name:"Chainlink",product:"LINK-USD"},
  {id:"avax",symbol:"AVAX",name:"Avalanche",product:"AVAX-USD"},
  {id:"ltc",symbol:"LTC",name:"Litecoin",product:"LTC-USD"},
  {id:"bch",symbol:"BCH",name:"Bitcoin Cash",product:"BCH-USD"},
  {id:"dot",symbol:"DOT",name:"Polkadot",product:"DOT-USD"},
  {id:"xlm",symbol:"XLM",name:"Stellar",product:"XLM-USD"},
  {id:"uni",symbol:"UNI",name:"Uniswap",product:"UNI-USD"},
  {id:"aave",symbol:"AAVE",name:"Aave",product:"AAVE-USD"},
  {id:"atom",symbol:"ATOM",name:"Cosmos",product:"ATOM-USD"},
  {id:"hbar",symbol:"HBAR",name:"Hedera",product:"HBAR-USD"},
];

export const MAX_ASSETS=12;

/** Quick picks in the Prices tab: the listed companies the Tracker follows most. Any other US ticker can be typed. */
export const SUGGESTED_STOCKS:readonly {symbol:string;name:string}[]=[
  {symbol:"NVDA",name:"Nvidia"},
  {symbol:"MSFT",name:"Microsoft"},
  {symbol:"GOOGL",name:"Alphabet"},
  {symbol:"AAPL",name:"Apple"},
  {symbol:"AMZN",name:"Amazon"},
  {symbol:"META",name:"Meta"},
  {symbol:"TSLA",name:"Tesla"},
  {symbol:"ORCL",name:"Oracle"},
  {symbol:"AMD",name:"AMD"},
  {symbol:"COIN",name:"Coinbase"},
];
const COIN_BY_ID=new Map(COINS.map((coin)=>[coin.id,coin]));
export const coinById=(id:string)=>COIN_BY_ID.get(id);

/** US tickers: 1 to 5 letters, with an optional share class ("BRK.B"). */
const STOCK=/^[A-Z]{1,5}(\.[A-Z]{1,2})?$/;

/** A typed ticker in canonical form ("brk-b " -> "BRK.B"), or null when it cannot be a US ticker. */
export function normalizeTicker(raw:string):string|null{
  const symbol=raw.trim().toUpperCase().replace(/^\$/,"").replace(/[-/]/g,".");
  return STOCK.test(symbol)?symbol:null;
}

/** Stable key for an asset, used in lists, the quotes API and as React keys: "coin:btc", "stock:AAPL". */
export const assetKey=(asset:Asset)=>`${asset.kind}:${asset.code}`;

export function parseAssetKey(key:string):Asset|null{
  const [kind,code=""]=key.split(":");
  if(kind==="coin")return COIN_BY_ID.has(code)?{kind,code}:null;
  if(kind==="stock"){const symbol=normalizeTicker(code);return symbol?{kind,code:symbol}:null;}
  return null;
}

// Inside the trackers cookie picks are "."-joined, so a coin is "*btc" and a stock "$BRK_B" (dot written as "_").
export const assetPick=(asset:Asset)=>asset.kind==="coin"?`*${asset.code}`:`$${asset.code.replace(".","_")}`;

export function parseAssetPick(part:string):Asset|null{
  if(part.startsWith("*"))return parseAssetKey(`coin:${part.slice(1)}`);
  if(part.startsWith("$"))return parseAssetKey(`stock:${part.slice(1).replace("_",".")}`);
  return null;
}
export const isAssetPick=(part:string)=>part.startsWith("*")||part.startsWith("$");

/** Unique, known assets in the order given, at most MAX_ASSETS. */
export function cleanAssets(keys:readonly string[]):string[]{
  const out:string[]=[];
  for(const key of keys){
    const asset=parseAssetKey(key);
    if(!asset)continue;
    const clean=assetKey(asset);
    if(!out.includes(clean))out.push(clean);
    if(out.length>=MAX_ASSETS)break;
  }
  return out;
}

export function assetLabel(asset:Asset):{name:string;symbol:string}{
  if(asset.kind==="coin"){const coin=COIN_BY_ID.get(asset.code);return {name:coin?.name??asset.code,symbol:coin?.symbol??asset.code.toUpperCase()};}
  return {name:asset.code,symbol:asset.code};
}
