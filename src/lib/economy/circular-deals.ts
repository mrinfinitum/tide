// Circular financing in the AI buildout: a chip maker or cloud invests in an AI company, which commits to spend money
// back on the investor's chips or cloud. These are the hand-checked deals behind the Economy page's "Circular deals"
// tab. Every deal carries its sources and meets the site's sourcing bar (lib/sources/citations.ts). Amounts are what
// was announced or committed, often "up to" and over years, not money already paid; each deal says which.
// Pure: the loops, totals and chart geometry are computed here, never in components.

import type {Citation,Confirmation} from "@/lib/sources/citations";

/** Money going into a company (a stake, warrants, a backstop) or money it commits to spend (chips, cloud). */
export type FlowKind="investment"|"spending";

export interface DealCompany{key:string;name:string;role:"Chips"|"AI lab"|"Cloud"|"Neocloud"}

export interface Deal{
  id:string;
  /** Who pays or invests. */
  from:string;
  /** Who receives the money or the stake. */
  to:string;
  kind:FlowKind;
  /** What the money buys, in plain words: "Equity stake", "Nvidia systems", "Cloud compute". */
  what:string;
  /** US dollars announced or committed; null when no figure was disclosed. */
  amountUsd:number|null;
  /** True when the figure is a ceiling ("up to"), paid out only as conditions are met. */
  upTo:boolean;
  /** How long the commitment runs, as announced: "about 5 years". */
  horizon?:string;
  /** When the deal was announced: YYYY-MM-DD, or YYYY-MM when the source gives only the month. */
  announced:string;
  /** Where it stands, as of the check date: "Announced", "Definitive agreement", "First $10B funded". */
  status:string;
  note?:string;
  /** False for a letter of intent or other non-binding announcement: listed in the table, left out of charts and totals. */
  binding:boolean;
  confirmation:Confirmation;
  sources:readonly Citation[];
}

export interface DealLoop{
  /** The company that invests and is paid back. */
  investor:string;
  /** The company that takes the money and spends it back. */
  recipient:string;
  invested:number;
  spentBack:number;
  investedUpTo:boolean;
  spentBackUpTo:boolean;
  deals:Deal[];
}

const sum=(deals:readonly Deal[])=>deals.reduce((total,deal)=>total+(deal.amountUsd??0),0);

/** "Feb 27, 2026", or "Feb 2026" for a month-only date. */
export function dealDate(date:string):string{
  const [y,m,d]=date.split("-").map(Number);
  const at=new Date(Date.UTC(y,m-1,d??1));
  return at.toLocaleDateString("en-US",d?{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}:{month:"short",year:"numeric",timeZone:"UTC"});
}

/** Binding deals only: letters of intent stay in the table but out of every chart and total. */
export const bindingDeals=(deals:readonly Deal[])=>deals.filter((deal)=>deal.binding);

/** Pairs where money flows both ways: one side invests, the other spends back with it. Largest loop first. */
export function dealLoops(deals:readonly Deal[]):DealLoop[]{
  const loops:DealLoop[]=[];
  const investments=deals.filter((deal)=>deal.kind==="investment");
  const pairs=new Set(investments.map((deal)=>`${deal.from}>${deal.to}`));
  for(const pair of pairs){
    const [investor,recipient]=pair.split(">");
    const ins=investments.filter((deal)=>deal.from===investor&&deal.to===recipient);
    const back=deals.filter((deal)=>deal.kind==="spending"&&deal.from===recipient&&deal.to===investor);
    if(!back.length)continue;
    loops.push({investor,recipient,invested:sum(ins),spentBack:sum(back),investedUpTo:ins.some((deal)=>deal.upTo),spentBackUpTo:back.some((deal)=>deal.upTo),deals:[...ins,...back]});
  }
  return loops.toSorted((a,b)=>b.invested+b.spentBack-(a.invested+a.spentBack));
}

export interface CompanyFlow{key:string;received:number;committed:number}

/** For each company: money it takes in (stakes and spending from others) and money it commits out. */
export function companyFlows(companies:readonly DealCompany[],deals:readonly Deal[]):CompanyFlow[]{
  return companies.map((company)=>({key:company.key,received:sum(deals.filter((deal)=>deal.to===company.key)),committed:sum(deals.filter((deal)=>deal.from===company.key))}));
}

export interface CompanyDeals{
  key:string;
  /** Disclosed dollars this company commits to others, and takes in from others. */
  paysOut:number;receives:number;
  /** Deals in each direction with no disclosed figure, so a total is never read as complete. */
  paysUndisclosed:number;receivesUndisclosed:number;
  /** True when any figure in that direction is a ceiling ("up to"). */
  paysUpTo:boolean;receivesUpTo:boolean;
  /** Every deal the company is on either side of: largest disclosed first, then undisclosed, newest first. */
  deals:Deal[];
}

/** One company's side of the network: what it pays out, what it takes in, and each of its deals. */
export function companyDeals(key:string,deals:readonly Deal[]):CompanyDeals{
  const out=deals.filter((deal)=>deal.from===key),into=deals.filter((deal)=>deal.to===key);
  return {
    key,paysOut:sum(out),receives:sum(into),
    paysUndisclosed:out.filter((deal)=>deal.amountUsd===null).length,receivesUndisclosed:into.filter((deal)=>deal.amountUsd===null).length,
    paysUpTo:out.some((deal)=>deal.upTo&&deal.amountUsd!==null),receivesUpTo:into.some((deal)=>deal.upTo&&deal.amountUsd!==null),
    deals:[...out,...into].toSorted((a,b)=>(b.amountUsd??-1)-(a.amountUsd??-1)||b.announced.localeCompare(a.announced)),
  };
}

/** Deals with a disclosed amount, largest first. */
export const dealsBySize=(deals:readonly Deal[])=>deals.filter((deal)=>deal.amountUsd!==null).toSorted((a,b)=>b.amountUsd!-a.amountUsd!);

/** Total disclosed, split by kind. */
export function totalsByKind(deals:readonly Deal[]):Record<FlowKind,number>{
  return {investment:sum(deals.filter((deal)=>deal.kind==="investment")),spending:sum(deals.filter((deal)=>deal.kind==="spending"))};
}

/** Each kind's share of all disclosed money, for the header's loop: two arcs drawn on one scale. Zero when nothing is disclosed. */
export function flowShares(totals:Record<FlowKind,number>):Record<FlowKind,number>{
  const all=totals.investment+totals.spending;
  return all>0?{investment:totals.investment/all,spending:totals.spending/all}:{investment:0,spending:0};
}

/** Companies that appear in at least one of the deals, as payer or payee. */
export function companiesInDeals(deals:readonly Deal[]):number{
  return new Set(deals.flatMap((deal)=>[deal.from,deal.to])).size;
}

/** A company on the network: `size` is its circle's radius, where arrows stop. */
export interface RingNode{key:string;x:number;y:number;angle:number;hub?:boolean;size?:number}
export interface RingEdge{deal:Deal;d:string;width:number;labelX:number;labelY:number}

/** Companies placed evenly on a circle, the first at the top, clockwise. */
export function ringNodes(keys:readonly string[],cx:number,cy:number,r:number,size?:number):RingNode[]{
  return keys.map((key,i)=>{const angle=-Math.PI/2+(2*Math.PI*i)/keys.length;return {key,x:cx+r*Math.cos(angle),y:cy+r*Math.sin(angle),angle,size};});
}

/** The AI labs in the middle, on a small inner circle, at the angles given (degrees, 0 = 3 o'clock, clockwise), so
 *  every supplier on the outer ring has a short arrow to each lab it deals with. */
export function hubNodes(hubs:readonly {key:string;angle:number}[],cx:number,cy:number,r:number,size?:number):RingNode[]{
  return hubs.map(({key,angle})=>{const a=(angle*Math.PI)/180;return {key,x:cx+r*Math.cos(a),y:cy+r*Math.sin(a),angle:a,hub:true,size};});
}

/** One curved arrow per deal between ring nodes. Two-way pairs bend to opposite sides so both stay visible; width
 *  grows with the square root of the amount (deals with no figure get the thinnest line). Each end stops `inset` short of
 *  a node, or `gap` beyond its circle when the node has a size. */
export function ringEdges(nodes:readonly RingNode[],deals:readonly Deal[],{inset=26,gap=6,minWidth=1.5,maxWidth=12}:{inset?:number;gap?:number;minWidth?:number;maxWidth?:number}={}):RingEdge[]{
  const at=new Map(nodes.map((node)=>[node.key,node]));
  const largest=Math.max(1,...deals.map((deal)=>deal.amountUsd??0));
  const seen=new Map<string,number>();
  return deals.flatMap((deal)=>{
    const a=at.get(deal.from),b=at.get(deal.to);
    if(!a||!b)return [];
    const pairKey=`${deal.from}>${deal.to}`;
    const nth=seen.get(pairKey)??0;seen.set(pairKey,nth+1);
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
    const ux=dx/len,uy=dy/len;
    const ia=a.size===undefined?inset:a.size+gap,ib=b.size===undefined?inset:b.size+gap;
    const sx=a.x+ux*ia,sy=a.y+uy*ia,ex=b.x-ux*ib,ey=b.y-uy*ib;
    // Bend to the left of the direction of travel, so A→B and B→A separate; repeat deals on one pair bend further.
    const bend=len*(0.16+0.08*nth);
    const mx=(sx+ex)/2-uy*bend,my=(sy+ey)/2+ux*bend;
    const width=deal.amountUsd===null?minWidth:minWidth+(maxWidth-minWidth)*Math.sqrt(deal.amountUsd/largest);
    // The curve's midpoint, for a label or hover target.
    const labelX=0.25*sx+0.5*mx+0.25*ex,labelY=0.25*sy+0.5*my+0.25*ey;
    return [{deal,d:`M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,width,labelX,labelY}];
  });
}

/** "$100B", "$6.3B", "$750M". */
export function usdShort(value:number):string{
  if(value>=1e12)return `$${(value/1e12).toFixed(value>=1e13?0:1).replace(/\.0$/,"")}T`;
  if(value>=1e9)return `$${(value/1e9).toFixed(value>=1e11?0:1).replace(/\.0$/,"")}B`;
  if(value>=1e6)return `$${(value/1e6).toFixed(0)}M`;
  return `$${value.toLocaleString("en-US")}`;
}
