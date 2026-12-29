"use client";

import {useState,type ReactNode} from "react";

/** Logo tiles rendered on the server (CompanyMark), keyed by company; companies without one show their name alone. */
export type CompanyMarks=Readonly<Record<string,ReactNode>>;
/** Logo files for the SVG network, keyed by company: drawn inside the node instead of the name. */
export type NodeLogos=Readonly<Record<string,{src:string;width:number;height:number}>>;
import {hubNodes,ringEdges,ringNodes,usdShort,type Deal,type DealCompany,type DealLoop,type FlowKind} from "@/lib/economy/circular-deals";

/** Investment in blue, spending back in orange: the site's first two identity hues, validated as a pair. */
export const KIND_COLOR:Record<FlowKind,string>={investment:"var(--hue-1)",spending:"var(--hue-2)"};
export const KIND_LABEL:Record<FlowKind,string>={investment:"Invests in",spending:"Spends on"};

const amount=(deal:Deal)=>deal.amountUsd===null?"Undisclosed":`${deal.upTo?"Up to ":""}${usdShort(deal.amountUsd)}`;

export function KindLegend(){
  return <p aria-hidden className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">{(Object.keys(KIND_COLOR) as FlowKind[]).map((kind)=><span key={kind} className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{background:KIND_COLOR[kind]}}/>{kind==="investment"?"Investment: stakes, warrants, backstops":"Spending back: chips and cloud"}</span>)}</p>;
}

/** The companies on a ring, one arrow per deal from payer to payee; line width grows with the amount. Hover or focus an
 *  arrow to read the deal. The deal table below the chart carries the same facts with sources. */
/** Room either side of the ring for the names set beside the left and right nodes. */
const SIDE=80;

export function DealRing({companies,ring,hubs,deals,logos={}}:{companies:readonly DealCompany[];ring:readonly string[];hubs:readonly {key:string;angle:number}[];deals:readonly Deal[];logos?:NodeLogos}){
  const size=560,cx=size/2,cy=size/2;
  const nodes=[...ringNodes(ring,cx,cy,size/2-70),...hubNodes(hubs,cx,cy,92)];
  const edges=ringEdges(nodes,deals,{inset:32,maxWidth:9});
  const name=new Map(companies.map((company)=>[company.key,company]));
  const [active,setActive]=useState<string|null>(null);
  const shown=edges.find((edge)=>edge.deal.id===active)?.deal;
  return <figure>
    <svg viewBox={`${-SIDE} 0 ${size+2*SIDE} ${size}`} className="mx-auto block h-auto w-full max-w-[980px]" role="img" aria-label={`${deals.length} deals among ${companies.length} companies, drawn as arrows from payer to payee. The table below lists each one.`}>
      <defs>{(Object.keys(KIND_COLOR) as FlowKind[]).map((kind)=><marker key={kind} id={`arrow-${kind}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill={KIND_COLOR[kind]}/></marker>)}</defs>
      {edges.map((edge)=>{const on=active===edge.deal.id,dim=active!==null&&!on;return <g key={edge.deal.id}>
        <path d={edge.d} fill="none" stroke={KIND_COLOR[edge.deal.kind]} strokeWidth={edge.width} strokeLinecap="round" markerEnd={`url(#arrow-${edge.deal.kind})`} opacity={dim?0.18:on?1:0.8}/>
        {/* A wider invisible stroke is the hover target, so thin deals are easy to point at. */}
        <path d={edge.d} fill="none" stroke="transparent" strokeWidth={Math.max(16,edge.width+10)} tabIndex={0} role="button"
          aria-label={`${name.get(edge.deal.from)?.name} ${KIND_LABEL[edge.deal.kind].toLowerCase()} ${name.get(edge.deal.to)?.name}: ${edge.deal.what}, ${amount(edge.deal)}`}
          onMouseEnter={()=>setActive(edge.deal.id)} onMouseLeave={()=>setActive(null)} onFocus={()=>setActive(edge.deal.id)} onBlur={()=>setActive(null)} className="cursor-pointer outline-none"/>
      </g>;})}
      {nodes.map((node)=>{const company=name.get(node.key)!;const right=!node.hub&&Math.cos(node.angle)>0.2,left=!node.hub&&Math.cos(node.angle)<-0.2;
        const logo=logos[node.key];const fit=logo?Math.min(42/logo.width,28/logo.height):0;const logoW=logo?logo.width*fit:0,logoH=logo?logo.height*fit:0;
        const lx=node.hub?node.x:node.x+Math.cos(node.angle)*40,ly=node.hub?node.y+30:node.y+Math.sin(node.angle)*40;
        return <g key={node.key}>
          {logo
            // A logo node: the mark on a white disc, with the name (and, on the ring, the role) set beside it.
            ?<><circle cx={node.x} cy={node.y} r={26} fill="#ffffff" stroke={node.hub?"var(--ink)":"var(--canvas)"} strokeWidth={node.hub?2:2}/>
              <image href={logo.src} x={node.x-logoW/2} y={node.y-logoH/2} width={logoW} height={logoH} preserveAspectRatio="xMidYMid meet"/>
              {node.hub
                ?<text x={node.x} y={node.y+44} textAnchor="middle" className="fill-[var(--ink)] text-[13px] font-semibold">{company.name}</text>
                :<text x={lx} y={ly+(Math.sin(node.angle)>0.5?10:Math.sin(node.angle)<-0.5?-12:-2)} textAnchor={right?"start":left?"end":"middle"}>
                  <tspan className="fill-[var(--ink)] text-[13px] font-semibold">{company.name}</tspan>
                  <tspan x={lx} dy={14} className="fill-[var(--muted)] text-[10.5px] uppercase tracking-wider">{company.role}</tspan>
                </text>}</>
            :<><circle cx={node.x} cy={node.y} r={26} fill={node.hub?"var(--chip-active,var(--raised))":"var(--raised)"} stroke={node.hub?"var(--ink)":"var(--canvas)"} strokeWidth={node.hub?1.5:2}/>
              <text x={node.x} y={node.y+4} textAnchor="middle" className="fill-[var(--ink)] text-[11px] font-medium">{company.name.length>9?company.name.slice(0,8)+"…":company.name}</text>
              {!node.hub&&<text x={lx} y={ly+(Math.sin(node.angle)>0.5?10:Math.sin(node.angle)<-0.5?-2:4)} textAnchor={right?"start":left?"end":"middle"} className="fill-[var(--muted)] text-[10.5px] uppercase tracking-wider">{company.role}</text>}</>}
        </g>;})}
    </svg>
    <figcaption className="mt-5 min-h-[3.5rem] text-center text-[15px] leading-7" aria-live="polite">
      {shown?<><span className="font-medium">{name.get(shown.from)?.name} → {name.get(shown.to)?.name}</span>: {shown.what}, <span className="number">{amount(shown)}</span>{shown.horizon?` over ${shown.horizon}`:""} · <span className="text-muted">{shown.status}</span></>
        :<span className="text-muted">Point at an arrow to read the deal. Each arrow runs from the company paying to the one receiving.</span>}
    </figcaption>
  </figure>;
}

/** Each loop as a pair of bars: what the investor put in, and what the recipient committed to spend back with it. */
export function LoopBars({loops,companies,marks={}}:{loops:readonly DealLoop[];companies:readonly DealCompany[];marks?:CompanyMarks}){
  const name=new Map(companies.map((company)=>[company.key,company.name]));
  const largest=Math.max(1,...loops.flatMap((loop)=>[loop.invested,loop.spentBack]));
  const bar=(value:number,kind:FlowKind,label:string,upTo:boolean)=><div className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 sm:grid-cols-[12rem_1fr]">
    <span className="truncate text-[13px] text-muted">{label}</span>
    <span className="flex items-center gap-2">{value>0&&<span className="h-3 rounded-r-[4px]" style={{width:`${Math.max(1.5,(value/largest)*100)}%`,background:KIND_COLOR[kind]}}/>}<span className="number shrink-0 text-[13px]">{value>0?`${upTo?"up to ":""}${usdShort(value)}`:<span className="text-muted">No dollar figure</span>}</span></span>
  </div>;
  return <ul className="space-y-6">{loops.map((loop)=><li key={`${loop.investor}-${loop.recipient}`} className="space-y-2">
    <p className="t-title flex flex-wrap items-center gap-x-3 gap-y-2"><span className="flex items-center gap-2.5">{marks[loop.investor]}{name.get(loop.investor)}</span><span aria-label="and" className="text-muted">⇄</span><span className="flex items-center gap-2.5">{marks[loop.recipient]}{name.get(loop.recipient)}</span></p>
    {bar(loop.invested,"investment",`${name.get(loop.investor)} puts in`,loop.investedUpTo)}
    {bar(loop.spentBack,"spending",`${name.get(loop.recipient)} spends back`,loop.spentBackUpTo)}
  </li>)}</ul>;
}

/** Every deal with a disclosed figure, largest first, colored by kind. */
export function DealSizeBars({deals,companies}:{deals:readonly Deal[];companies:readonly DealCompany[]}){
  const name=new Map(companies.map((company)=>[company.key,company.name]));
  const largest=Math.max(1,...deals.map((deal)=>deal.amountUsd??0));
  return <ol className="space-y-2.5">{deals.map((deal)=><li key={deal.id} className="grid grid-cols-1 gap-1 sm:grid-cols-[17rem_1fr] sm:items-center sm:gap-4">
    <span className="truncate text-[13px]"><span className="font-medium">{name.get(deal.from)} → {name.get(deal.to)}</span> <span className="text-muted">· {deal.what}</span></span>
    <span className="flex items-center gap-2"><span className="h-3 rounded-r-[4px]" style={{width:`${Math.max(1,(deal.amountUsd!/largest)*100)}%`,background:KIND_COLOR[deal.kind]}}/><span className="number shrink-0 text-[13px]">{amount(deal)}</span></span>
  </li>)}</ol>;
}

/** Each quarter as one bar of 100% revenue: one segment per disclosed customer (10% or more), the rest in gray. */
export function TopCustomerBars({quarters}:{quarters:readonly {label:string;shares:readonly number[]}[]}){
  return <ul className="space-y-4">{quarters.map((quarter)=>{const named=quarter.shares.reduce((s,v)=>s+v,0);return <li key={quarter.label} className="grid gap-2 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
    <span className="text-[13px] text-muted">{quarter.label}</span>
    <div>
      <div role="img" aria-label={`${quarter.label}: ${quarter.shares.length} customers at ${quarter.shares.join("%, ")}% of revenue, ${named}% together`} className="flex h-4 w-full gap-[2px] overflow-hidden rounded-[4px]">
        {quarter.shares.map((share,i)=><span key={i} className="h-full" style={{width:`${share}%`,background:"var(--hue-1)"}}/>)}
        <span className="h-full grow bg-chip"/>
      </div>
      <p className="number mt-1.5 text-[13px]">{named}% from {quarter.shares.length} {quarter.shares.length===1?"customer":"customers"} <span className="text-muted">· {quarter.shares.map((s)=>`${s}%`).join(", ")}</span></p>
    </div>
  </li>;})}</ul>;
}
